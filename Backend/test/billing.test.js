import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { after, before, test } from "node:test";

// Its own database, next to the real one, because the other tests run at the same time.
const url = new URL(process.env.DATABASE_URL);
url.pathname += "_billing_test";
process.env.DATABASE_URL = url.href;
execSync("npx prisma migrate deploy", { stdio: "pipe" });
Object.assign(process.env, { RAZORPAY_KEY_ID: "rzp_test_key", RAZORPAY_KEY_SECRET: "key-secret", RAZORPAY_WEBHOOK_SECRET: "hook-secret", PAYMENTS_TEST_MODE: "true" });
const { charge, fake, pay, plans, subscriptions } = await import("./fake-razorpay.js");
const { app } = await import("../src/app.js");
const { prisma } = await import("../src/db/index.js");
const { addMonth, reconcile } = await import("../src/services/billing.js");
const { mailer } = await import("../src/services/email.js");
await prisma.subscription.deleteMany();
await prisma.order.deleteMany();
await prisma.providerPlan.deleteMany();
await prisma.user.deleteMany();
await prisma.promo.update({ where: { code: "XMAS50" }, data: { endsAt: null, used: 0, maxUses: null } });

const DAY = 24 * 60 * 60 * 1000;
const mails = [];
mailer.send = async (mail) => void mails.push(mail);
const mailed = async (to, subject) => {
  for (let i = 0; i < 100; i++, await new Promise((r) => setTimeout(r, 20))) if (mails.some((m) => m.to === to && m.subject.includes(subject))) return;
  throw new Error(`No email "${subject}" to ${to}: ${mails.map((m) => m.subject)}`);
};
let server, base;
before(() => new Promise((done) => (server = app.listen(0, "127.0.0.1", () => { base = `http://127.0.0.1:${server.address().port}/api`; done(); }))));
after(async () => { server.close(); await prisma.$disconnect(); });

let n = 0;
async function newUser() {
  const u = { email: `payer${++n}@example.test`, cookie: "" };
  u.call = async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { cookie: u.cookie, "x-forwarded-for": `10.1.0.${n}`, "content-type": "application/json" }, body: body && JSON.stringify(body) });
    if (res.headers.get("set-cookie")) u.cookie = res.headers.get("set-cookie").split(";")[0];
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
  assert.equal((await u.call("POST", "/auth/signup", { name: "Payer", email: u.email, password: "a-test-password" })).status, 201);
  u.me = async () => (await u.call("GET", "/auth/me")).body;
  u.billing = async () => (await u.call("GET", "/billing")).body;
  u.start = async (order) => {
    const res = await u.call("POST", "/billing/orders", { addOns: [], ...order });
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body.checkout.subscription_id;
  };
  u.confirm = (r) => u.call("POST", "/billing/confirm", { paymentId: r.razorpay_payment_id, subscriptionId: r.razorpay_subscription_id, signature: r.razorpay_signature });
  u.buy = async (order) => {
    const id = await u.start(order);
    assert.deepEqual((await u.confirm(pay(id))).body, { active: !subscriptions.get(id).start_at });
    return id;
  };
  u.id = (await u.me()).id;
  return u;
}
const hook = (id, { secret = "hook-secret" } = {}) => {
  const body = JSON.stringify({ event: "subscription.charged", payload: { subscription: { entity: { id } } } });
  return fetch(`${base}/webhooks/razorpay`, { method: "POST", headers: { "content-type": "application/json", "x-razorpay-signature": createHmac("sha256", secret).update(body).digest("hex") }, body }).then((r) => r.status);
};
/** Makes a subscription older, here and at Razorpay. */
async function travel(id, days) {
  const s = subscriptions.get(id);
  for (const k of ["current_start", "current_end", "start_at"]) if (s[k]) s[k] -= days * 86400;
  const row = await prisma.subscription.findUnique({ where: { providerId: id } });
  await prisma.subscription.update({ where: { id: row.id }, data: { startsAt: new Date(row.startsAt - days * DAY), paidUntil: row.paidUntil && new Date(row.paidUntil - days * DAY) } });
}
const ordersOf = (u) => prisma.order.findMany({ where: { userId: u.id }, orderBy: { id: "asc" } });

test("a plan is given only after Razorpay confirms the payment, once per payment", async () => {
  const [u, thief] = [await newUser(), await newUser()];
  const id = await u.start({ plan: "pro", expected: 2999 });
  assert.equal(plans.get(subscriptions.get(id).plan_id).item.amount, 299900, "paise");
  assert.equal((await u.me()).plan, "free");
  assert.equal(await hook(id), 200, "a true message before the payment");
  assert.equal((await u.me()).plan, "free", "changes nothing");
  const forged = { razorpay_payment_id: "pay_x", razorpay_subscription_id: id, razorpay_signature: "0".repeat(64) };
  assert.equal((await u.confirm(forged)).status, 400);
  assert.equal((await u.confirm({ ...forged, razorpay_signature: undefined })).status, 400);
  const paid = pay(id);
  assert.equal((await thief.confirm(paid)).status, 400, "someone else's payment");
  assert.equal((await u.confirm(paid)).status, 200);
  assert.equal((await u.me()).plan, "pro");
  assert.deepEqual(await Promise.all([hook(id), hook(id), hook(id)]), [200, 200, 200]);
  assert.deepEqual((await ordersOf(u)).map((o) => [o.amount, o.status]), [[2999, "paid"]]);
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro" })).status, 409);
  assert.equal((await thief.me()).plan, "free");
});

test("webhooks need the right signature, and alone are enough to give the plan", async () => {
  const u = await newUser();
  const id = await u.start({ plan: "pro" });
  pay(id);
  assert.equal(await hook(id, { secret: "wrong" }), 400);
  assert.equal((await fetch(`${base}/webhooks/razorpay`, { method: "POST", body: "{}" })).status, 400);
  assert.equal((await u.me()).plan, "free");
  assert.equal(await hook("sub_of_another_site"), 200);
  fake.down = true;
  assert.equal(await hook(id), 502, "Razorpay sends it again");
  fake.down = false;
  assert.equal(await hook(id), 200);
  assert.equal((await u.me()).plan, "pro");
});

test("starting again stops the first checkout, and a double click makes one", async () => {
  const u = await newUser();
  const first = await u.start({ plan: "pro" });
  const second = await u.start({ plan: "pro" });
  assert.equal(subscriptions.get(first).status, "cancelled");
  pay(second);
  const both = await newUser();
  const replies = await Promise.all([1, 2, 3].map(() => both.call("POST", "/billing/orders", { plan: "pro" })));
  assert.ok(replies.some((r) => r.status === 201));
  const open = await prisma.subscription.findMany({ where: { userId: both.id, status: "created" } });
  assert.equal(open.length, 1);
  assert.equal([...subscriptions.values()].filter((s) => s.status === "created").length, 1, "nothing else can be paid");
  // Paid, but the browser closed before it told us: buying again finds that payment instead of charging twice.
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro" })).status, 409);
  assert.equal((await u.me()).plan, "pro");
});

test("renewals: paid on time, late, failed for good", async () => {
  const u = await newUser();
  const id = await u.buy({ plan: "pro", addOns: ["agents"] });
  await travel(id, 31);
  charge(id);
  await reconcile();
  assert.equal((await ordersOf(u)).length, 2, "found without a webhook");
  assert.equal((await u.billing()).subscriptions[0].renews, true);

  await travel(id, 31);
  subscriptions.get(id).status = "pending";
  subscriptions.get(id).current_end += 30 * 86400;
  await hook(id);
  await mailed(u.email, "did not go through");
  assert.equal((await u.me()).plan, "pro", "stays on while Razorpay tries again");
  assert.equal((await u.billing()).subscriptions[0].late, true);
  assert.ok((await prisma.subscription.findUnique({ where: { providerId: id } })).paidUntil < new Date(), "a new month that is not paid does not count");

  subscriptions.get(id).status = "halted";
  await hook(id);
  assert.deepEqual([(await u.me()).plan, (await u.me()).addOns], ["free", []]);
  assert.equal(subscriptions.get(id).status, "cancelled", "and no charge can come later");
  assert.deepEqual((await u.billing()).canBuy, ["pro", "business"]);
});

test("cancelling stops the charges at once and keeps the paid time, and the plan can be continued", async () => {
  const u = await newUser();
  const id = await u.buy({ plan: "pro" });
  const extra = await u.buy({ addOns: ["agents"] });
  assert.deepEqual((await u.me()).addOns, ["agents"]);
  fake.down = true;
  assert.equal((await u.call("POST", "/billing/cancel", {})).status, 502, "no false promise");
  fake.down = false;
  assert.equal((await u.call("POST", "/billing/cancel", {})).status, 204);
  assert.deepEqual([id, extra].map((s) => subscriptions.get(s).status), ["cancelled", "cancelled"]);
  await mailed(u.email, "plan is cancelled");
  assert.deepEqual([(await u.me()).plan, (await u.me()).addOns], ["pro", ["agents"]]);
  assert.equal((await u.call("POST", "/billing/cancel", {})).status, 409);
  assert.equal((await u.call("POST", "/billing/orders", { addOns: ["agents"] })).status, 409, "add-ons cannot outlive the plan");

  // Continue: the next payment is only due when the paid time is over.
  const until = (await prisma.subscription.findUnique({ where: { providerId: id } })).paidUntil;
  assert.equal((await u.call("GET", "/billing/quote?plan=pro")).body.startsAt, until.toISOString());
  const next = await u.buy({ plan: "pro" });
  assert.equal(subscriptions.get(next).start_at, until / 1000);
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro" })).status, 409);
  for (const s of [id, extra, next]) await travel(s, 30);
  await reconcile();
  assert.equal((await u.me()).plan, "pro", "no gap while the first payment comes in");
  assert.deepEqual((await u.me()).addOns, []);
  charge(next);
  await hook(next);
  assert.equal((await ordersOf(u)).length, 3);

  assert.equal((await u.call("POST", "/billing/cancel", {})).status, 204);
  await travel(next, 31);
  await reconcile();
  assert.equal((await u.me()).plan, "free", "over when the paid time is over");
});

test("an add-on is cancelled on its own", async () => {
  const [u, other] = [await newUser(), await newUser()];
  const plan = await u.buy({ plan: "pro" });
  const pack = await u.buy({ addOns: ["agents"] });
  const { id } = (await u.billing()).subscriptions.find((s) => !s.plan);
  assert.equal((await other.call("POST", "/billing/cancel", { id })).status, 404);
  assert.equal((await u.call("POST", "/billing/cancel", { id })).status, 204);
  assert.deepEqual([plan, pack].map((s) => subscriptions.get(s).status), ["active", "cancelled"]);
  await travel(pack, 31);
  await reconcile();
  assert.deepEqual([(await u.me()).plan, (await u.me()).addOns], ["pro", []]);
});

test("a promo price ends by itself, with a warning, and is only for new customers", async () => {
  await prisma.promo.update({ where: { code: "XMAS50" }, data: { maxUses: 1, used: 0 } });
  const used = async () => (await prisma.promo.findUnique({ where: { code: "XMAS50" } })).used;
  const [u, late] = [await newUser(), await newUser()];
  const id = await u.start({ plan: "pro", code: "XMAS50" });
  const { months } = await prisma.promo.findUnique({ where: { code: "XMAS50" } });
  assert.deepEqual([subscriptions.get(id).total_count, plans.get(subscriptions.get(id).plan_id).item.amount], [months, 149900]);
  assert.equal((await late.call("POST", "/billing/orders", { plan: "pro", code: "XMAS50" })).status, 409, "the last use is taken");
  subscriptions.get(id).status = "expired";
  await reconcile();
  assert.equal(await used(), 0, "an unpaid checkout gives it back");
  const again = await u.buy({ plan: "pro", code: "XMAS50" });
  for (let i = 1; i < months; i++) { await travel(again, 30); charge(again); await hook(again); }
  assert.equal(await used(), 1);
  assert.equal(subscriptions.get(again).status, "completed");
  assert.equal((await u.me()).plan, "pro");
  await reconcile();
  assert.ok(!mails.some((m) => m.to === u.email && m.subject.includes("offer ends")), "not yet");
  await travel(again, 25);
  await reconcile();
  await reconcile();
  assert.equal(mails.filter((m) => m.to === u.email && m.subject.includes("offer ends")).length, 1);
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro", code: "XMAS50" })).status, 409, "not for a second time");
  await travel(again, 6);
  await reconcile();
  assert.equal((await u.me()).plan, "free");
  await prisma.promo.update({ where: { code: "XMAS50" }, data: { maxUses: null } });
});

test("Business replaces Pro as soon as it is paid", async () => {
  const u = await newUser();
  const pro = await u.buy({ plan: "pro" });
  const business = await u.start({ plan: "business" });
  assert.equal(subscriptions.get(pro).status, "active", "not before");
  await u.confirm(pay(business));
  assert.equal((await u.me()).plan, "business");
  assert.deepEqual([pro, business].map((s) => subscriptions.get(s).status), ["cancelled", "active"]);
  await travel(pro, 31);
  await reconcile();
  assert.equal((await u.me()).plan, "business");
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro" })).status, 409);
});

test("a customer deletes their account: only with the password, and payments stop first", async () => {
  const [u, admin] = [await newUser(), await newUser()];
  const id = await u.buy({ plan: "pro" });
  const remove = (currentPassword) => u.call("DELETE", "/settings/account", { currentPassword });
  assert.equal((await remove()).status, 400);
  assert.equal((await remove("wrong")).status, 403);
  assert.equal(subscriptions.get(id).status, "active");
  await prisma.user.update({ where: { id: admin.id }, data: { isAdmin: true, totpOn: true } });
  assert.equal((await admin.call("DELETE", "/settings/account", { currentPassword: "a-test-password" })).status, 403, "admins cannot");
  const own = admin.cookie;
  assert.equal((await admin.call("POST", `/admin/users/${u.id}/view`)).status, 204);
  assert.equal((await admin.call("DELETE", "/settings/account", { currentPassword: "a-test-password" })).status, 403, "nor while viewing a customer");
  admin.cookie = own;

  fake.down = true;
  assert.equal((await remove("a-test-password")).status, 502);
  fake.down = false;
  assert.equal((await u.me()).plan, "pro", "still there");
  const { erase } = await import("../src/services/billing.js");
  await assert.rejects(prisma.$transaction((tx) => erase(tx, u.id)), { status: 409 }, "never while something still charges");

  const [{ id: orderId }] = await prisma.order.findMany({ where: { userId: u.id } });
  const cookie = u.cookie;
  assert.equal((await remove("a-test-password")).status, 204);
  assert.equal(subscriptions.get(id).status, "cancelled");
  assert.equal(await prisma.user.count({ where: { id: u.id } }), 0);
  assert.equal((await prisma.order.findUnique({ where: { id: orderId } })).userId, null, "kept for the books");
  await mailed(u.email, "account is deleted");
  u.cookie = cookie;
  assert.equal((await u.call("GET", "/auth/me")).status, 401);
  assert.equal((await u.call("POST", "/auth/login", { email: u.email, password: "a-test-password" })).status, 401);
});

test("admins: payments are stopped before an account is deleted or suspended", async () => {
  const [admin, u, v] = [await newUser(), await newUser(), await newUser()];
  await prisma.user.update({ where: { id: admin.id }, data: { isAdmin: true, isSuperAdmin: true, totpOn: true } });
  const id = await u.buy({ plan: "pro" });
  assert.equal((await admin.call("PATCH", `/admin/users/${u.id}`, { plan: "free" })).status, 409);
  assert.equal((await admin.call("DELETE", `/admin/users/${u.id}`, { email: v.email })).status, 400);
  assert.equal(subscriptions.get(id).status, "active", "a wrong email cancels nothing");
  fake.down = true;
  assert.equal((await admin.call("DELETE", `/admin/users/${u.id}`, { email: u.email })).status, 502);
  assert.equal((await admin.call("PATCH", `/admin/users/${u.id}`, { suspended: true })).status, 502);
  fake.down = false;
  assert.equal((await u.me()).plan, "pro", "still there");
  const [shown] = (await admin.call("GET", `/admin/users/${u.id}`)).body.subscriptions;
  assert.deepEqual([shown.plan, shown.status, shown.test, "providerId" in shown], ["pro", "active", false, false]);
  assert.equal((await admin.call("DELETE", `/admin/users/${u.id}`, { email: u.email })).status, 204);
  assert.equal(subscriptions.get(id).status, "cancelled");
  assert.equal(await prisma.order.count({ where: { userId: null, subscription: { providerId: id } } }), 1, "kept for the books");
  assert.equal(await hook(id), 200);

  const other = await v.buy({ plan: "pro" });
  assert.equal((await admin.call("PATCH", `/admin/users/${v.id}`, { suspended: true })).status, 204);
  assert.equal(subscriptions.get(other).status, "cancelled");
});

test("a plan given by an admin is not touched by payments for add-ons", async () => {
  const u = await newUser();
  await prisma.user.update({ where: { id: u.id }, data: { plan: "business" } });
  const pack = await u.buy({ addOns: ["agents"] });
  await u.call("POST", "/billing/cancel", {});
  await travel(pack, 31);
  await reconcile();
  assert.deepEqual([(await u.me()).plan, (await u.me()).addOns], ["business", []]);
});

test("a month later is never a month too far", () => {
  assert.equal(addMonth(new Date("2027-01-31T10:00:00Z")).toISOString(), "2027-02-28T10:00:00.000Z");
  assert.equal(addMonth(new Date("2026-12-26T10:00:00Z")).toISOString(), "2027-01-26T10:00:00.000Z");
});
