import { onDuplicate, prisma, withUserLock } from "../db/index.js";
import { startViewing, readToken } from "../middleware/auth.js";
import * as Admin from "../models/admin.js";
import { deleteSession, deleteSessionsOf } from "../models/session.js";
import { findByEmail, findById, update as updateUser } from "../models/user.js";
import { confirmPassword } from "../services/accounts.js";
import { clearForAdmin, erase, stopAll } from "../services/billing.js";
import { canEmail, inBackground, sendNotice } from "../services/email.js";
import { off as twoStepOff } from "../services/two-step.js";
import { fullRunCalls } from "../services/pricing.js";
import { found, HttpError } from "../utils/http-error.js";
import * as validate from "../utils/validate.js";

const PLANS = ["free", "pro", "business"];
const pageOf = (req) => (/^[1-9]\d{0,5}$/.test(req.query.page) ? Number(req.query.page) : 1);

export const overview = async (req, res) => res.json(await Admin.overview());
export const history = async (req, res) => res.json(await Admin.history({ page: pageOf(req) }));
export const catalog = async (req, res) => res.json(await Admin.catalog());
export const showUser = async (req, res) => res.json(found(await Admin.user(req.params.id), "User"));

export async function users(req, res) {
  const q = validate.text(req.query.q ?? "", "Search", { optional: true });
  res.json(await Admin.users({ q, page: pageOf(req) }));
}

/** Stops the customer's payments, once it is sure that the admin may do this. If a payment cannot be stopped, nothing else happens. */
async function stopPayments(req, email) {
  const user = found(await findById(req.params.id), "User");
  if (user.isAdmin) throw new HttpError(403, "This is an admin account. Remove its admin access first.");
  if (email !== undefined && email !== user.email) throw new HttpError(400, "That is not this account's email.");
  await stopAll(user.id);
}

/** Runs `change(tx, user)` on a locked account. Other admins' accounts are off limits unless `admins` is set. */
const onAccount = (req, change, { admins = false } = {}) =>
  withUserLock(req.params.id, async (tx) => {
    const user = found(await findById(req.params.id, tx), "User");
    if (user.isAdmin && !admins) throw new HttpError(403, "This is an admin account. Remove its admin access first.");
    return change(tx, user);
  });

export async function updateAccount(req, res) {
  const { plan, suspended } = req.body;
  if (plan === undefined && suspended === undefined) throw new HttpError(400, "Nothing to change.");
  if (plan !== undefined && !PLANS.includes(plan)) throw new HttpError(400, "Unknown plan.");
  if (suspended !== undefined) validate.boolean(suspended, "suspended");
  if (suspended) await stopPayments(req);
  await onAccount(
    req,
    async (tx, user) => {
      if (plan && plan !== user.plan) {
        await clearForAdmin(tx, user.id);
        // Add-ons raise the limits of a paid plan, so they end with it.
        await updateUser(user.id, { plan, ...(plan === "free" && { addOns: [] }) }, tx);
        await Admin.record(tx, req.user.id, "Changed plan", { detail: `${user.plan} to ${plan}`, targetUserId: user.id });
      }
      if (suspended !== undefined && suspended !== user.suspended) {
        await updateUser(user.id, { suspended }, tx);
        if (suspended) await tx.session.deleteMany({ where: { userId: user.id } });
        await Admin.record(tx, req.user.id, suspended ? "Suspended account" : "Restored account", { targetUserId: user.id });
      }
    },
    // Ordinary admins only manage customers.
    { admins: suspended === undefined && req.user.isSuperAdmin },
  );
  res.status(204).end();
}

/** Deletes the account and all its research for good. */
export async function removeAccount(req, res) {
  const email = validate.email(req.body.email);
  await stopPayments(req, email);
  await onAccount(req, async (tx, user) => {
    if (email !== user.email) throw new HttpError(400, "That is not this account's email.");
    await erase(tx, user.id);
    // No email here: a deleted customer should not live on in the history.
    await Admin.record(tx, req.user.id, "Deleted account", { targetUserId: user.id });
  });
  res.status(204).end();
}

export const admins = async (req, res) => res.json(await Admin.admins());

const ROLES = { none: "no admin access", admin: "admin", super: "super admin" };
const roleOf = (user) => (user.isSuperAdmin ? "super" : user.isAdmin ? "admin" : "none");

/** PUT /admin/admins { email, role, currentPassword }. The password stops someone with a stolen session from letting others in. */
export async function setRole(req, res) {
  const { role, currentPassword } = req.body;
  const email = validate.email(req.body.email);
  if (typeof role !== "string" || !Object.hasOwn(ROLES, role)) throw new HttpError(400, "Choose the access this person gets.");
  await confirmPassword(req.user, currentPassword);
  const target = await findByEmail(email);
  if (!target) throw new HttpError(404, "No account uses this email. Ask them to sign up first.");
  // So there is always at least one super admin.
  if (target.id === req.user.id) throw new HttpError(409, "You cannot change your own access. Another super admin can.");
  const changed = await prisma.$transaction(async (tx) => {
    // Both rows, in one order, so that two super admins cannot remove each other at the same moment.
    await tx.$queryRaw`SELECT id FROM users WHERE id IN (${req.user.id}, ${target.id}) ORDER BY id FOR UPDATE`;
    if (!(await findById(req.user.id, tx))?.isSuperAdmin) throw new HttpError(403, "Only a super admin can do this.");
    const user = found(await findById(target.id, tx), "User");
    if (user.email !== email) throw new HttpError(409, "This account just changed its email. Reload the page.");
    if (user.suspended && role !== "none") throw new HttpError(409, "This account is suspended. Restore it first.");
    if (roleOf(user) === role) return false;
    await updateUser(user.id, { isAdmin: role !== "none", isSuperAdmin: role === "super", ...(role === "none" && twoStepOff) }, tx);
    await Admin.record(tx, req.user.id, "Changed admin access", { detail: `${ROLES[roleOf(user)]} to ${ROLES[role]}`, targetUserId: user.id });
    return true;
  });
  if (changed) {
    // Also ends "remember me", which admins do not get.
    await deleteSessionsOf(target.id);
    if (canEmail()) inBackground(() => sendNotice(target.email, "admin access"));
  }
  res.status(204).end();
}

/** Opens a customer's account as they see it. The history records it before access is given. */
export async function viewAs(req, res) {
  const id = await onAccount(req, async (tx, user) => {
    if (user.suspended) throw new HttpError(409, "Restore this account before opening it.");
    await Admin.record(tx, req.user.id, "Opened account as customer", { targetUserId: user.id });
    return user.id;
  });
  await startViewing(res, id, req.user.id);
  await deleteSession(readToken(req));
  res.status(204).end();
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const print = (v) => (v === null ? "none" : v instanceof Date ? v.toISOString().slice(0, 10) : Array.isArray(v) ? v.join(", ") || "none" : String(v));
/** "price: 2999 to 3499; agents: 5 to 6" */
const changesText = (before, after) => Object.keys(after).filter((k) => !same(before[k], after[k])).map((k) => `${k}: ${print(before[k])} to ${print(after[k])}`).join("; ");

/** Saves a price-list row and what changed in it. */
async function saveRow(req, table, where, data, what) {
  await prisma.$transaction(async (tx) => {
    const before = found(await tx[table].findUnique({ where }), what);
    const detail = changesText(before, data);
    if (!detail) return;
    await tx[table].update({ where, data });
    await Admin.record(tx, req.user.id, `Changed ${what}`, { detail });
  });
}

export async function updatePlan(req, res) {
  const { id } = req.params;
  if (!PLANS.includes(id)) throw new HttpError(404, "Plan not found.");
  const { price, competitors, agents, dailyCalls, features } = req.body;
  const data = {
    price: validate.integer(price, "Price", { max: id === "free" ? 0 : undefined }),
    competitors: competitors === null ? null : validate.integer(competitors, "Competitors", { min: 1, max: 10_000 }),
    agents: validate.integer(agents, "AI agents", { max: 10_000 }),
    dailyCalls: validate.integer(dailyCalls, "AI requests a day", { max: 100_000 }),
    features: validate.list(features, "Features", { max: 10 }),
  };
  const needed = fullRunCalls(data.competitors);
  if (data.dailyCalls < needed) throw new HttpError(400, `AI requests a day must be at least ${needed}, or this plan could never finish its research.`);
  await saveRow(req, "planConfig", { id }, data, `${id} plan`);
  res.status(204).end();
}

export async function updateAddOn(req, res) {
  const { name, note, price, agents, active } = req.body;
  const data = {
    name: validate.text(name, "Name", { max: 80 }),
    note: validate.text(note, "Description"),
    price: validate.integer(price, "Price"),
    agents: validate.integer(agents, "Extra agents", { max: 1000 }),
    active: validate.boolean(active, "On sale"),
  };
  const row = found(await prisma.addOn.findUnique({ where: { id: req.params.id } }), "Add-on");
  if (row.once && data.active) throw new HttpError(400, "This one is bought once, and only monthly add-ons can be sold for now.");
  await saveRow(req, "addOn", { id: req.params.id }, data, `add-on ${req.params.id}`);
  res.status(204).end();
}

function readPromo(body) {
  const { endsOn } = body;
  // The last day counts in full, in Indian time.
  const endsAt = endsOn ? new Date(`${validate.text(endsOn, "Last day")}T23:59:59+05:30`) : null;
  if (endsAt && (!/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || Number.isNaN(endsAt.getTime()))) throw new HttpError(400, "Enter a valid last day.");
  return {
    label: validate.text(body.label, "Name of the offer", { max: 40 }),
    percent: validate.integer(body.percent, "Discount", { min: 1, max: 99 }),
    months: validate.integer(body.months, "Months", { min: 1, max: 36 }),
    plans: validate.list(body.plans, "plans", { allowed: ["pro", "business"], min: 1 }),
    endsAt,
    maxUses: body.maxUses === null ? null : validate.integer(body.maxUses, "Most uses", { min: 1 }),
    active: validate.boolean(body.active, "Active"),
    featured: validate.boolean(body.featured, "Advertised"),
  };
}
const onlyOneFeatured = (tx, data, code) => data.featured && tx.promo.updateMany({ where: { featured: true, code: { not: code } }, data: { featured: false } });

export async function createPromo(req, res) {
  const code = validate.text(req.body.code, "Code", { max: 30 }).toUpperCase();
  if (!/^[A-Z0-9-]{3,}$/.test(code)) throw new HttpError(400, "Use 3 or more letters, numbers or dashes for the code.");
  const data = readPromo(req.body);
  await prisma.$transaction(async (tx) => {
    await onlyOneFeatured(tx, data, code);
    await tx.promo.create({ data: { code, ...data } }).catch(onDuplicate(new HttpError(409, `${code} already exists.`)));
    await Admin.record(tx, req.user.id, `Created promo ${code}`, { detail: `${data.percent}% off, ${data.months} month(s)` });
  });
  res.status(201).json({ code });
}

export async function updatePromo(req, res) {
  const { code } = req.params;
  const data = readPromo(req.body);
  await prisma.$transaction(async (tx) => {
    const before = found(await tx.promo.findUnique({ where: { code } }), "Promo code");
    const detail = changesText(before, data);
    if (!detail) return;
    await onlyOneFeatured(tx, data, code);
    await tx.promo.update({ where: { code }, data });
    await Admin.record(tx, req.user.id, `Changed promo ${code}`, { detail });
  });
  res.status(204).end();
}

export async function removePromo(req, res) {
  const { code } = req.params;
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.promo.deleteMany({ where: { code } });
    found(count, "Promo code");
    await Admin.record(tx, req.user.id, `Deleted promo ${code}`);
  });
  res.status(204).end();
}
