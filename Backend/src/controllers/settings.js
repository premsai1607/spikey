import { withUserLock } from "../db/index.js";
import { clearSession, startSession } from "../middleware/auth.js";
import { record } from "../models/admin.js";
import { deleteSessionsOf } from "../models/session.js";
import * as Token from "../models/email-token.js";
import { defaultPreferences, findById, preferencesOf, publicUser, update } from "../models/user.js";
import * as Workspace from "../models/workspace.js";
import { confirmPassword } from "../services/accounts.js";
import { erase, stopAll } from "../services/billing.js";
import { found, HttpError } from "../utils/http-error.js";
import { canEmail, inBackground, sendDeleted, sendNotice, sendVerification } from "../services/email.js";
import { hashPassword } from "../utils/password.js";
import * as validate from "../utils/validate.js";

export const team = async (req, res) => res.json([{ name: req.user.name, role: "Owner" }, ...(await Workspace.find(req.user.id)).team]);

export async function saveProfile(req, res) {
  const { name, email, company, website, currentPassword } = req.body;
  const changes = {
    name: validate.text(name, "Full name"),
    email: validate.email(email),
    company: validate.text(company, "Company"),
    website: validate.site(website, "Website", { optional: true }),
  };
  const moved = changes.email !== req.user.email;
  if (moved) {
    await confirmPassword(req.user, currentPassword);
    changes.emailVerifiedAt = null;
  }
  const user = await update(req.user.id, changes);
  res.json(publicUser(user));
  if (moved && canEmail()) {
    if (req.user.emailVerifiedAt) inBackground(() => sendNotice(req.user.email, "email address"));
    inBackground(() => sendVerification(user));
  }
}

/** Also logs out every other device. */
export async function changePassword(req, res) {
  const password = validate.password(req.body.newPassword);
  await confirmPassword(req.user, req.body.currentPassword);
  await update(req.user.id, { passwordHash: await hashPassword(password) });
  await Promise.all([deleteSessionsOf(req.user.id), Token.removeAll(req.user.id, "reset")]);
  await startSession(res, req.user.id, false);
  res.status(204).end();
  if (canEmail()) inBackground(() => sendNotice(req.user.email, "password"));
}

/** Deletes the account and everything in it for good. If a payment cannot be stopped, nothing else happens. */
export async function removeAccount(req, res) {
  await confirmPassword(req.user, req.body.currentPassword);
  const refuseAdmin = (user) => {
    // So that the last super admin cannot disappear.
    if (user.isAdmin) throw new HttpError(403, "This is an admin account. Another super admin must remove its admin access first.");
  };
  refuseAdmin(req.user);
  await stopAll(req.user.id);
  await withUserLock(req.user.id, async (tx) => {
    refuseAdmin(found(await findById(req.user.id, tx), "User"));
    await erase(tx, req.user.id);
    await record(tx, null, "Customer deleted their account", { targetUserId: req.user.id });
  });
  clearSession(res);
  res.status(204).end();
  if (canEmail()) inBackground(() => sendDeleted(req.user.email));
}

export async function savePreferences(req, res) {
  const changes = {};
  for (const [key, value] of Object.entries(req.body)) {
    if (!Object.hasOwn(defaultPreferences, key)) throw new HttpError(400, `Unknown preference: ${key}.`);
    if (typeof defaultPreferences[key] === "boolean") changes[key] = validate.boolean(value, key);
    else if (typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)) changes[key] = value;
    else throw new HttpError(400, "Enter a time such as 22:00.");
  }
  const preferences = await withUserLock(req.user.id, async (tx) => {
    const merged = { ...preferencesOf(await findById(req.user.id, tx)), ...changes };
    await update(req.user.id, { preferences: merged }, tx);
    return merged;
  });
  res.json(preferences);
}
