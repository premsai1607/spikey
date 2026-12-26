import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";
import { prisma, withUserLock } from "../db/index.js";
import { findById, update } from "../models/user.js";
import { HttpError } from "../utils/http-error.js";
import { inBackground, sendCancelled, sendEnding, sendPaymentFailed } from "./email.js";
import { quote } from "./pricing.js";
import * as razorpay from "./razorpay.js";

// Razorpay decides what was paid. Our `subscriptions` table is a copy of its record, and an account's plan follows from that copy.
// Webhooks and the browser only say "look again", so a repeated, late or missing message does no harm.

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** Razorpay tries a failed renewal again for three days. Nobody loses their plan in that time. */
const GRACE = 4 * DAY;
/** Without a promo it runs until it is cancelled. Razorpay wants a number of months, so ten years. */
const NO_END = 120;
const FINAL = ["cancelled", "completed", "expired"];
const RUNNING = ["authenticated", "active", "pending"];

export const canPay = () => Boolean(env.razorpay) || env.testPayments;
const isTest = (sub) => sub.providerId.startsWith("test_");
/** Will money be taken again without the customer doing anything? */
export const renews = (sub) => RUNNING.includes(sub.status) && !(sub.months && sub.paidCount >= sub.months);
export const isLive = (sub, now = Date.now()) => {
  const end = (sub.paidUntil ?? sub.startsAt).getTime() + (renews(sub) ? GRACE : 0);
  return sub.status !== "created" && sub.startsAt <= now && end > now;
};

/** 31 January plus a month is 28 February, not 3 March. */
export function addMonth(from) {
  const to = new Date(from);
  to.setUTCMonth(to.getUTCMonth() + 1);
  if (to.getUTCDate() !== from.getUTCDate()) to.setUTCDate(0);
  return to;
}

const subscriptionsOf = (userId, tx = prisma) => tx.subscription.findMany({ where: { userId }, orderBy: { id: "asc" } });

/** What this user may buy now. */
function choices(user, subs) {
  const running = subs.filter((s) => s.plan && renews(s));
  // Cancelled, or a promo that ran out, but paid for a while longer.
  const ending = running.length ? undefined : subs.findLast((s) => s.plan && isLive(s));
  return {
    canBuy: ["pro", "business"].filter((plan) => ending || (plan === "pro" ? user.plan === "free" && !running.length : user.plan !== "business" && !running.some((s) => s.plan === "business"))),
    // An add-on does nothing without a plan, so it cannot outlive one.
    canAddOn: user.plan !== "free" && !ending,
    canUsePromo: !subs.some((s) => s.paidCount > 0),
    /** Moving up starts today. Anything else starts when the paid time is over. */
    startsAt: (plan) => (ending && !(plan === "business" && ending.plan === "pro") && ending.paidUntil > Date.now() + 2 * HOUR ? ending.paidUntil : null),
    /** Add-ons that keep running next to a new plan. */
    owned: (plan) => (plan ? subs.filter((s) => !s.plan && renews(s)).flatMap((s) => s.addOns) : user.addOns),
  };
}

/** Everything the billing page shows. */
export async function status(user) {
  const [subs, orders] = await Promise.all([subscriptionsOf(user.id), prisma.order.findMany({ where: { userId: user.id }, omit: { userId: true, paymentId: true, subscriptionId: true }, orderBy: { id: "desc" }, take: 24 })]);
  const { canBuy, canAddOn, canUsePromo } = choices(user, subs);
  const shown = subs.filter((s) => s.status !== "created" && (isLive(s) || renews(s)));
  return { plan: user.plan, addOns: user.addOns, canBuy, canAddOn, canUsePromo, canPay: canPay(), testMode: !env.razorpay && env.testPayments, subscriptions: shown.map(publicSubscription), orders };
}
export const publicSubscription = (s) => ({ id: s.id, plan: s.plan, addOns: s.addOns, amount: s.amount, months: s.months, paidCount: s.paidCount, startsAt: s.startsAt, paidUntil: s.paidUntil, renews: renews(s), late: s.status === "pending" });

/** Prices an order for this user, or says why they cannot place it. */
async function check(user, { plan, addOns, code }, tx = prisma) {
  const options = choices(user, await subscriptionsOf(user.id, tx));
  if (plan && !["pro", "business"].includes(plan)) throw new HttpError(400, "Choose the Pro or the Business plan.");
  if (plan && !options.canBuy.includes(plan)) throw new HttpError(409, "You are already on a paid plan. To move to a smaller one, cancel first.");
  if (!plan && user.plan === "free") throw new HttpError(409, "Upgrade to Pro before buying add-ons.");
  if (!plan && !options.canAddOn) throw new HttpError(409, "Your plan is ending. Continue your plan before buying add-ons.");
  const owned = options.owned(plan);
  if (addOns.some((id) => owned.includes(id))) throw new HttpError(409, "You already have that add-on.");
  const price = await quote({ plan, addOns, code: options.canUsePromo ? code : "" }, tx);
  return { ...price, owned, startsAt: options.startsAt(plan) };
}
export async function price(user, order) {
  const { owned, ...rest } = await check(user, order);
  const options = await prisma.addOn.findMany({ where: { active: true, once: false, id: { notIn: owned } }, select: { id: true, name: true, note: true, price: true }, orderBy: { id: "asc" } });
  return { ...rest, options, canPay: canPay(), testMode: !env.razorpay && env.testPayments };
}

/** Razorpay needs a "plan" for every price. Each one is made once and used again. */
async function providerPlan(name, amount) {
  const key = `${env.razorpay.keyId}:${amount}:${name}`;
  const known = await prisma.providerPlan.findUnique({ where: { key } });
  if (known) return known.providerId;
  const { id } = await razorpay.createPlan(name, amount);
  await prisma.providerPlan.upsert({ where: { key }, create: { key, providerId: id }, update: {} });
  return id;
}

/** Starts a purchase. In test mode it is done at once. Otherwise it returns what Razorpay's window needs. */
export async function buy(userId, { plan, addOns, code, expected }) {
  // Under the lock, and again just before saving: a double click must not buy twice.
  const ready = async (tx) => {
    const user = await findById(userId, tx);
    const order = await check(user, { plan, addOns, code }, tx);
    if (code && !order.promo) throw new HttpError(409, `The code ${code} is not valid for this order. Remove it and check the new total.`);
    // Prices can change while someone is on the checkout page. Never charge more than they saw.
    if (expected !== undefined && expected !== order.today) throw new HttpError(409, "The price has changed. Reload the page to see the new total.");
    if (order.today < 1) throw new HttpError(400, "There is nothing to pay for this order. Please contact us.");
    if (!canPay()) throw new HttpError(501, "Payments are not connected yet. You have not been charged.");
    return { user, order };
  };
  const save = async (tx, { order }, providerId) => {
    // Counted now, in one statement, so that two buyers cannot both take the last use. An unpaid checkout gives it back.
    if (order.promo) {
      const { count } = await tx.promo.updateMany({ where: { code: order.promo.code, OR: [{ maxUses: null }, { used: { lt: prisma.promo.fields.maxUses } }] }, data: { used: { increment: 1 } } });
      if (!count) throw new HttpError(409, `The code ${order.promo.code} has been used up. Remove it and check the new total.`);
    }
    return tx.subscription.create({ data: { userId, providerId, plan, addOns, amount: order.today, promoCode: order.promo?.code, months: order.promo?.months, startsAt: order.startsAt ?? new Date() } });
  };

  if (!env.razorpay) {
    return withUserLock(userId, async (tx) => {
      const row = await save(tx, await ready(tx), `test_${randomUUID()}`);
      await write(tx, row, testRecord(row), testPayments(row));
      return { amount: row.amount, checkout: null };
    });
  }

  await withUserLock(userId, ready);
  // Someone who left the payment window and comes back: the first one must not be payable any more.
  for (const old of await prisma.subscription.findMany({ where: { userId, status: "created" } })) {
    // If it turns out to be paid, it stays, and ready() below refuses a second purchase.
    if ((await sync(old)).status === "created") await stop(old);
  }
  const { user, order } = await withUserLock(userId, ready);
  const names = await prisma.addOn.findMany({ where: { id: { in: addOns } }, select: { name: true }, orderBy: { id: "asc" } });
  const name = ["Spikey", plan === "pro" ? "Pro" : plan === "business" ? "Business" : "", ...names.map((a) => `+ ${a.name}`)].filter(Boolean).join(" ");
  const remote = await razorpay.createSubscription({
    plan_id: await providerPlan(name, order.today),
    total_count: order.promo?.months ?? NO_END,
    expire_by: Math.floor((Date.now() + HOUR) / 1000),
    ...(order.startsAt && { start_at: Math.floor(order.startsAt.getTime() / 1000) }),
  });
  try {
    await withUserLock(userId, async (tx) => {
      if (await tx.subscription.count({ where: { userId, status: "created" } })) throw new HttpError(409, "This order was started twice. Try again in a minute.");
      const again = await ready(tx);
      if (again.order.today !== order.today) throw new HttpError(409, "The price has changed. Reload the page to see the new total.");
      await save(tx, { order }, remote.id);
    });
  } catch (err) {
    // Nobody has seen it yet, and unpaid ones end by themselves after an hour.
    await razorpay.cancelSubscription(remote.id).catch(() => {});
    throw err;
  }
  return { amount: order.today, checkout: { key: env.razorpay.keyId, subscription_id: remote.id, name: "Spikey", description: name, prefill: { name: user.name, email: user.email } } };
}

/** The browser says the payment went through. The signature proves it, and then Razorpay's record decides. */
export async function confirm(userId, { paymentId, subscriptionId, signature }) {
  const row = typeof subscriptionId === "string" && (await prisma.subscription.findFirst({ where: { providerId: subscriptionId, userId } }));
  if (!env.razorpay || !row || isTest(row) || !razorpay.isPayment(paymentId, row.providerId, signature)) throw new HttpError(400, "This payment could not be checked. If you were charged, your plan changes within a few minutes.");
  // Razorpay can need a moment to write down what it just took. Later the webhook or reconcile() catches it.
  for (let tries = 0; tries < 4; tries++) {
    if (tries) await new Promise((done) => setTimeout(done, 1500));
    if ((await sync(row)).granted) return true;
  }
  return false;
}

/** What Razorpay would say about a test subscription: every month is paid on time. */
function testRecord(row, now = new Date()) {
  const same = { status: row.status, paid_count: row.paidCount, current_end: row.paidUntil && row.paidUntil / 1000 };
  if (FINAL.includes(row.status)) return same;
  const from = row.paidUntil ?? row.startsAt;
  if (from > now) return { ...same, status: row.paidCount ? "active" : "authenticated" };
  if (row.months && row.paidCount >= row.months) return { ...same, status: "completed" };
  return { status: "active", paid_count: row.paidCount + 1, current_end: addMonth(from) / 1000 };
}
const testPayments = (row) => [{ paymentId: null, amount: row.amount }];

/** Saves Razorpay's record of one subscription, then gives or takes what it pays for. Returns the row before and after. */
async function write(tx, { id }, remote, payments) {
  const before = await tx.subscription.findUniqueOrThrow({ where: { id } });
  // An answer that is older than what we have, or about one that has ended, does not change its status.
  const status = FINAL.includes(before.status) || remote.paid_count < before.paidCount ? before.status : remote.status;
  // Razorpay moves to the next month before it is paid. Only a payment buys more time.
  const paid = remote.paid_count > before.paidCount && remote.current_end;
  const after = await tx.subscription.update({ where: { id }, data: { status, ...(paid && { paidCount: remote.paid_count, paidUntil: new Date(remote.current_end * 1000) }) } });
  if (paid || payments.some((p) => p.paymentId)) {
    const { userId, plan, addOns, promoCode } = after;
    const data = payments.map((p) => ({ ...p, userId, plan, addOns, promoCode, status: isTest(after) ? "test" : "paid", subscriptionId: id }));
    await tx.order.createMany({ data, skipDuplicates: true });
  }
  if (before.status === "created" && FINAL.includes(status) && !after.paidCount && after.promoCode) await tx.promo.updateMany({ where: { code: after.promoCode, used: { gt: 0 } }, data: { used: { decrement: 1 } } });
  if (after.userId) await give(tx, after.userId);
  return { before, after: { ...after, granted: isLive(after) } };
}

/** Changes the account only when a subscription starts or runs out, so that a plan given by an admin stays. */
async function give(tx, userId) {
  const [user, subs] = [await findById(userId, tx), await subscriptionsOf(userId, tx)];
  const live = subs.filter((s) => isLive(s));
  const changed = subs.filter((s) => s.granted !== isLive(s));
  if (!user || !changed.length) return;
  for (const s of changed) await tx.subscription.update({ where: { id: s.id }, data: { granted: !s.granted } });
  const plan = !changed.some((s) => s.plan) ? user.plan : (["business", "pro"].find((p) => live.some((s) => s.plan === p)) ?? "free");
  const lost = changed.filter((s) => s.granted).flatMap((s) => s.addOns);
  const addOns = plan === "free" ? [] : [...new Set([...user.addOns.filter((a) => !lost.includes(a)), ...live.flatMap((s) => s.addOns)])];
  await update(userId, { plan, addOns }, tx);
}

const locked = (row, work) => (row.userId ? withUserLock(row.userId, work) : prisma.$transaction(work));

/** Reads one subscription from Razorpay and saves it. */
async function refresh(row) {
  let remote, payments;
  if (isTest(row)) [remote, payments] = [testRecord(row), testPayments(row)];
  else {
    remote = await razorpay.getSubscription(row.providerId);
    const known = await prisma.order.count({ where: { subscriptionId: row.id } });
    payments = remote.paid_count > known ? await razorpay.paymentsOf(row.providerId) : [];
  }
  const { before, after } = await locked(row, (tx) => write(tx, row, remote, payments));
  if (after.userId && after.status !== before.status && (after.status === "halted" || (after.status === "pending" && before.status !== "halted"))) {
    const user = await findById(after.userId);
    if (user) inBackground(() => sendPaymentFailed(user, after));
  }
  return after;
}

export async function sync(row) {
  const after = await refresh(row);
  if (after.userId) await tidy(after.userId);
  return after;
}

/** Stops all further charges of one subscription. What is paid for stays until `paidUntil`. */
async function stop(row) {
  if (isTest(row)) return locked(row, (tx) => write(tx, row, { status: "cancelled", paid_count: row.paidCount }, [])).then((r) => r.after);
  // First take in what was paid, so that no paid time is lost.
  const now = await refresh(row);
  if (FINAL.includes(now.status)) return now;
  if (["authenticated", "active"].includes(now.status) && !now.paidCount && now.startsAt <= new Date() && now.startsAt > Date.now() - DAY) throw new HttpError(409, "Your payment is still being processed. Try again in a few minutes.");
  try {
    await razorpay.cancelSubscription(now.providerId);
  } catch (err) {
    // It may have ended by itself in the meantime.
    const again = await refresh(now);
    if (FINAL.includes(again.status)) return again;
    throw err;
  }
  return refresh(now);
}

/** Stops every charge of an account. Throws when one could not be stopped. */
export async function stopAll(userId) {
  for (const row of await prisma.subscription.findMany({ where: { userId, status: { notIn: FINAL } } })) await stop(row);
}

/** Deletes an account for good, inside a transaction that holds its lock, after stopAll(). Orders stay, without a name. */
export async function erase(tx, userId) {
  // Bought in another tab while we were stopping the rest. Without an account, nobody could cancel it.
  if (await tx.subscription.count({ where: { userId, status: { notIn: FINAL } } })) throw new HttpError(409, "A payment was started just now. Try again.");
  await tx.user.delete({ where: { id: userId } });
}

export async function cancel(user, id) {
  const subs = (await subscriptionsOf(user.id)).filter((s) => renews(s) || s.status === "halted");
  const one = subs.find((s) => s.id === id);
  if (id !== undefined && !one) throw new HttpError(404, "Subscription not found.");
  if (!subs.length) throw new HttpError(409, "There is nothing to cancel. You will not be charged again.");
  // Add-ons do nothing without a plan, so they stop with it.
  if (one && !one.plan) await stop(one);
  else await stopAll(user.id);
  const ends = (await subscriptionsOf(user.id)).filter((s) => (one && !one.plan ? s.id === one.id : isLive(s)));
  const until = ends.map((s) => s.paidUntil).sort((a, b) => b - a)[0] ?? null;
  inBackground(() => sendCancelled(user, one && !one.plan ? "add-on" : "plan", until));
}

/** Stops what nobody should be charged for: a plan that was replaced, add-ons without a plan, and payments that failed for good. */
async function tidy(userId) {
  const [user, all] = [await findById(userId), await subscriptionsOf(userId)];
  if (!user) return;
  const newest = all.findLast((s) => s.plan && s.granted && isLive(s));
  const unwanted = all.filter((s) => (s.plan ? newest && s.id < newest.id && renews(s) : user.plan === "free" && renews(s)) || (s.status === "halted" && !isLive(s)));
  // One that fails is tried again by the next reconcile().
  for (const s of unwanted) await stop(s).catch((err) => console.error(`Subscription ${s.id} was not stopped:`, err.message));
}

let running = false;
/** Catches what no webhook told us, ends what ran out, and writes to people whose promo price is ending. */
export async function reconcile() {
  if (running) return;
  running = true;
  try {
    const now = new Date();
    // Once test mode is off, plans that nobody paid for end.
    if (!env.testPayments) await prisma.subscription.updateMany({ where: { providerId: { startsWith: "test_" }, status: { notIn: FINAL } }, data: { status: "cancelled", paidUntil: now } });
    const due = await prisma.subscription.findMany({
      where: { OR: [
        { status: { notIn: FINAL }, startsAt: { lte: now }, OR: [{ paidUntil: null }, { paidUntil: { lte: now } }] },
        { status: "created" },
        { granted: true, status: { in: FINAL }, OR: [{ paidUntil: null }, { paidUntil: { lte: now } }] },
      ] },
      orderBy: { id: "asc" },
    });
    for (const row of due) await (FINAL.includes(row.status) ? locked(row, (tx) => row.userId && give(tx, row.userId)).then(() => row.userId && tidy(row.userId)) : sync(row)).catch((err) => console.error(`Subscription ${row.id} was not checked:`, err.message));
    const several = await prisma.subscription.groupBy({ by: ["userId"], where: { userId: { not: null }, status: { in: RUNNING } }, _count: true, having: { userId: { _count: { gt: 1 } } } });
    for (const { userId } of several) await tidy(userId);
    await remind(now);
  } finally {
    running = false;
  }
}

async function remind(now) {
  const soon = await prisma.subscription.findMany({ where: { granted: true, plan: { not: null }, months: { not: null }, remindedAt: null, status: { not: "cancelled" }, paidUntil: { gt: now, lte: new Date(now.getTime() + 7 * DAY) } }, include: { user: true } });
  for (const sub of soon.filter((s) => s.user && !s.user.suspended && !renews(s))) {
    try {
      const others = await subscriptionsOf(sub.userId);
      if (!others.some((s) => s.plan && renews(s))) {
        const next = await quote({ plan: sub.plan, addOns: [] });
        await sendEnding(sub.user, sub, next.today);
      }
      await prisma.subscription.update({ where: { id: sub.id }, data: { remindedAt: now } });
    } catch (err) {
      console.error("An email was not sent:", err.message);
    }
  }
}

/** Test subscriptions cost nobody anything, so an admin's change simply replaces them. Real ones have to be cancelled. */
export async function clearForAdmin(tx, userId) {
  const subs = await subscriptionsOf(userId, tx);
  if (subs.some((s) => !isTest(s) && (renews(s) || isLive(s) || s.status === "halted"))) throw new HttpError(409, "This customer pays through Razorpay, so their plan follows their payments. They can cancel or upgrade on their billing page.");
  await tx.subscription.updateMany({ where: { userId, providerId: { startsWith: "test_" } }, data: { status: "cancelled", granted: false, paidUntil: null } });
}
