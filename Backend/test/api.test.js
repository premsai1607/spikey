import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { after, before, test } from "node:test";

// The tests use their own database next to the real one, for example spikey_test, and empty it first.
const url = new URL(process.env.DATABASE_URL);
url.pathname += "_test";
process.env.DATABASE_URL = url.href;
execSync("npx prisma migrate deploy", { stdio: "pipe" });
process.env.PAYMENTS_TEST_MODE = "true";
process.env.GEMINI_API_KEY = "test-key";
const { app } = await import("../src/app.js");
const { prisma } = await import("../src/db/index.js");
const { createAccount } = await import("../src/services/accounts.js");
const { sampleAccount } = await import("./sample-data.js");
await prisma.user.deleteMany();
// The real offer ends on a date. The tests must not.
await prisma.promo.update({ where: { code: "XMAS50" }, data: { endsAt: null, used: 0 } });

let server, base;
before(() => new Promise((done) => (server = app.listen(0, "127.0.0.1", () => { base = `http://127.0.0.1:${server.address().port}/api`; done(); }))));
after(async () => { server.close(); await prisma.$disconnect(); });

const password = "a-test-password";
let n = 0;

/** A signed-up user with their own cookie. New accounts are empty; `sample` gives them the demo data on the Pro plan. */
async function newUser({ sample = false } = {}) {
  const user = { email: `user${++n}@example.test`, cookie: "", ip: `10.0.0.${n}` };
  user.call = async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { cookie: user.cookie, "x-forwarded-for": user.ip, ...(body && { "content-type": "application/json" }) }, body: body && JSON.stringify(body) });
    const set = res.headers.get("set-cookie");
    if (set) user.cookie = set.split(";")[0];
    return { status: res.status, body: res.status === 204 ? null : await res.json(), set };
  };
  const account = { name: "Test User", email: user.email, password };
  if (sample) await createAccount(account, sampleAccount);
  const res = await user.call("POST", sample ? "/auth/login" : "/auth/signup", account);
  assert.equal(res.status, sample ? 200 : 201);
  assert.ok(!JSON.stringify(res.body).includes("hash"));
  assert.match(res.set, /HttpOnly/);
  return user;
}

test("login, logout and lockout", async () => {
  const u = await newUser();
  const old = u.cookie;
  assert.equal((await u.call("POST", "/auth/logout")).status, 204);
  u.cookie = old;
  assert.equal((await u.call("GET", "/auth/me")).status, 401, "the old cookie is dead after logout");
  assert.equal((await u.call("POST", "/auth/signup", { name: "X", email: u.email.toUpperCase(), password })).status, 409);
  assert.equal((await u.call("POST", "/auth/login", { email: u.email, password, remember: true })).status, 200);
  assert.equal((await u.call("GET", "/auth/me")).body.email, u.email);
  for (let i = 0; i < 10; i++) assert.equal((await u.call("POST", "/auth/login", { email: u.email, password: "wrong" })).status, 401);
  assert.equal((await u.call("POST", "/auth/login", { email: u.email, password })).status, 429);
});

test("Continue with Google: makes, finds and links accounts, and never opens someone else's", async () => {
  const { env } = await import("../src/config/env.js");
  const { google: mine } = env;
  const realFetch = globalThis.fetch;
  let claims, sent;
  globalThis.fetch = async (url, options) => {
    if (url !== "https://oauth2.googleapis.com/token") return realFetch(url, options);
    sent = Object.fromEntries(options.body);
    return Response.json({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.x` });
  };
  const get = async (path, cookie = "") => {
    const res = await realFetch(base + path, { redirect: "manual", headers: { cookie, "x-forwarded-for": "10.9.9.9" } });
    return { to: res.headers.get("location"), cookies: res.headers.getSetCookie() };
  };
  /** The whole trip. `change` spoils what Google says, `query` what the browser brings back. */
  const google = async (person, { change, query } = {}) => {
    const start = await get("/auth/google");
    const asked = new URL(start.to).searchParams;
    claims = { iss: "https://accounts.google.com", aud: "client", exp: Date.now() / 1000 + 60, nonce: asked.get("nonce"), email_verified: true, name: "G Person", ...person, ...change };
    const { to, cookies } = await get(`/auth/google/callback?${new URLSearchParams({ code: "c", state: asked.get("state"), ...query })}`, start.cookies[0].split(";")[0]);
    const session = cookies.find((c) => c.startsWith("spikey_session="))?.split(";")[0];
    return { to, me: session ? await realFetch(`${base}/auth/me`, { headers: { cookie: session } }).then((r) => r.json()) : null };
  };
  try {
    env.google = null;
    assert.equal((await get("/auth/google")).to, "/login#google-off");
    env.google = { id: "client", secret: "top-secret" };
    const start = await get("/auth/google");
    assert.ok(start.to.startsWith("https://accounts.google.com/o/oauth2/v2/auth?") && !start.to.includes("top-secret"));
    assert.match(start.cookies[0], /HttpOnly; SameSite=Lax/);

    const ann = { sub: "1", email: "Ann@gmail.com" };
    const first = await google(ann);
    assert.deepEqual([first.to, first.me.email, first.me.emailVerified, first.me.hasPassword], ["/onboarding/website", "ann@gmail.com", true, false]);
    assert.deepEqual([sent.client_secret, sent.redirect_uri], ["top-secret", "http://localhost:3000/api/auth/google/callback"]);
    const again = await google({ ...ann, email: "renamed@gmail.com" });
    assert.deepEqual([again.to, again.me.id], ["/dashboard", first.me.id], "known by id, not by email");

    for (const change of [{ aud: "other" }, { iss: "https://evil.example" }, { exp: 1 }, { nonce: "old" }, { sub: "" }]) assert.deepEqual(await google(ann, { change }), { to: "/login#google-failed", me: null }, JSON.stringify(change));
    assert.equal((await google(ann, { query: { state: "f".repeat(64) } })).me, null, "started in another browser");
    assert.deepEqual(await google(ann, { query: { error: "access_denied" } }), { to: "/login", me: null });

    // No password: neither the dummy one nor an empty one works, and what needs it says so.
    const u = await newUser();
    for (const guess of ["no such account", "null"]) assert.equal((await u.call("POST", "/auth/login", { email: "ann@gmail.com", password: guess })).status, 401);

    // A stranger signed up with this address and never confirmed it.
    await prisma.user.update({ where: { email: u.email }, data: { email: "victim@gmail.com" } });
    const victim = await google({ sub: "2", email: "victim@gmail.com" });
    assert.equal(victim.to, "/dashboard");
    assert.equal((await u.call("GET", "/auth/me")).status, 401, "the stranger is logged out");
    assert.equal((await u.call("POST", "/auth/login", { email: "victim@gmail.com", password })).status, 401);

    // A confirmed account keeps its password, and is linked only when Google knows who has the mailbox.
    const v = await newUser();
    await prisma.user.update({ where: { email: v.email }, data: { emailVerifiedAt: new Date() } });
    assert.deepEqual(await google({ sub: "3", email: v.email }), { to: "/login#google-email", me: null });
    assert.deepEqual(await google({ sub: "3", email: v.email, hd: "example.test" }, { change: { email_verified: false } }), { to: "/login#google-email", me: null });
    assert.equal((await google({ sub: "3", email: v.email, hd: "example.test" })).me.hasPassword, true);
    await prisma.user.update({ where: { email: v.email }, data: { totpOn: true } });
    assert.deepEqual(await google({ sub: "3", email: v.email }).then(({ to, me }) => [to, me.email]), ["/two-step", undefined], "Google does not skip the code");
    await prisma.user.update({ where: { email: v.email }, data: { totpOn: false } });
    assert.equal((await v.call("GET", "/auth/me")).status, 200);
    assert.equal((await google({ sub: "4", email: v.email, hd: "example.test" })).to, "/login#google-email", "it has another Google account");
    await prisma.user.update({ where: { email: v.email }, data: { suspended: true } });
    assert.deepEqual(await google({ sub: "3", email: v.email }), { to: "/login#google-suspended", me: null });
    // Another address: usable, but Spikey still asks to confirm it.
    assert.equal((await google({ sub: "5", email: "own@example.test" })).me.emailVerified, false);
  } finally {
    globalThis.fetch = realFetch;
    env.google = mine;
  }
});

test("contact page: anyone can write, only admins can read, and it is limited", async () => {
  const { env } = await import("../src/config/env.js");
  const [u, admin, visitor] = [await newUser(), await newUser(), await newUser()];
  await prisma.contactMessage.deleteMany();
  await prisma.user.update({ where: { email: admin.email }, data: { isAdmin: true, totpOn: true } });
  visitor.cookie = "";
  const mail = env.contactEmail;
  env.contactEmail = "team@example.test";
  try {
    const good = { name: "Asha <b>", email: "Asha@Example.test", text: "Hello\nthere" };
    for (const bad of [{ name: "" }, { email: "x" }, { text: " " }, { text: "a".repeat(5001) }, { text: ["x"] }]) assert.equal((await visitor.call("POST", "/contact", { ...good, ...bad })).status, 400, JSON.stringify(bad).slice(0, 40));
    assert.equal((await visitor.call("POST", "/contact", { ...good, fax: "1" })).status, 204);
    assert.equal(await prisma.contactMessage.count(), 0, "a program filled in the hidden field");
    assert.equal((await visitor.call("POST", "/contact", good)).status, 204);
    const sent = await mailTo("team@example.test", "New message");
    assert.deepEqual(sent.replyTo, { name: "Asha <b>", address: "asha@example.test" });
    assert.ok(!sent.html.includes("<b>)") && !sent.html.includes("Asha <b>"), "nothing typed becomes HTML");
    for (let i = 0; i < 4; i++) assert.equal((await visitor.call("POST", "/contact", good)).status, 204);
    assert.equal((await visitor.call("POST", "/contact", good)).status, 429);

    assert.equal((await visitor.call("GET", "/admin/messages")).status, 401);
    assert.equal((await u.call("GET", "/admin/messages")).status, 404);
    const read = async () => (await admin.call("GET", "/admin/messages")).body.messages;
    const [newest] = await read();
    assert.deepEqual([newest.email, newest.text, newest.done], ["asha@example.test", "Hello\nthere", false]);
    assert.equal((await admin.call("PATCH", `/admin/messages/${newest.id}`, { done: true })).status, 204);
    assert.equal((await read()).at(-1).id, newest.id, "answered ones go last");
    assert.equal((await admin.call("DELETE", `/admin/messages/${newest.id}`)).status, 204);
    assert.equal((await admin.call("DELETE", `/admin/messages/${newest.id}`)).status, 404);
    assert.equal((await read()).length, 4);
  } finally {
    env.contactEmail = mail;
  }
});

test("two-step login: admins must set it up, and then a password alone opens nothing", async () => {
  const { codeAt } = await import("../src/services/two-step.js");
  // Test values from RFC 6238, cut to 6 digits.
  const rfc = Buffer.from("12345678901234567890").toString("hex");
  assert.deepEqual([59, 1111111109, 20000000000].map((t) => codeAt(rfc, Math.floor(t / 30))), ["287082", "081804", "353130"]);

  const [boss, u] = [await newUser(), await newUser()];
  const row = () => prisma.user.findUnique({ where: { email: boss.email } });
  const step = () => Math.floor(Date.now() / 30_000);
  const code = async (ahead = 0) => codeAt((await row()).totpSecret, step() + ahead);
  /** As if the last code was used long ago. */
  const later = () => prisma.user.update({ where: { email: boss.email }, data: { totpStep: null } });
  const signIn = () => boss.call("POST", "/auth/login", { email: boss.email, password, remember: true });
  await prisma.user.update({ where: { email: boss.email }, data: { isAdmin: true, isSuperAdmin: true } });
  assert.equal((await boss.call("GET", "/admin/overview")).status, 403, "closed until it is set up");
  assert.equal((await u.call("POST", "/settings/two-step", { currentPassword: password })).status, 403, "only for admins");
  assert.equal((await boss.call("POST", "/settings/two-step", { currentPassword: "wrong" })).status, 403);

  const old = boss.cookie;
  const { secret, link } = (await boss.call("POST", "/settings/two-step", { currentPassword: password })).body;
  assert.match(secret, /^[A-Z2-7]{32}$/);
  assert.ok(link.startsWith("otpauth://totp/Spikey%3A") && link.includes(secret));
  assert.equal((await signIn()).body.twoStep, false, "not in use before the first code");
  assert.equal((await boss.call("POST", "/settings/two-step/confirm", { code: "12345" })).status, 403);
  const { recoveryCodes } = (await boss.call("POST", "/settings/two-step/confirm", { code: await code() })).body;
  assert.equal(new Set(recoveryCodes).size, 8);
  assert.ok(!JSON.stringify(await row()).includes(recoveryCodes[0].replaceAll("-", "")), "only hashes are stored");
  assert.equal((await boss.call("GET", "/admin/overview")).status, 200);
  assert.equal((await fetch(`${base}/auth/me`, { headers: { cookie: old } })).status, 401, "other devices are logged out");
  assert.equal((await boss.call("POST", "/settings/two-step", { currentPassword: password })).status, 409, "a stolen session cannot swap the phone");

  // Half a login.
  assert.deepEqual((await signIn()).body, { twoStep: true });
  for (const path of ["/auth/me", "/admin/overview", "/dashboard"]) assert.equal((await boss.call("GET", path)).status, 401, path);
  assert.equal((await boss.call("POST", "/settings/two-step/confirm", { code: "000000" })).status, 401);
  assert.equal((await boss.call("POST", "/auth/two-step", { code: await code() })).status, 403, "that code was used already");
  await later();
  assert.equal((await boss.call("POST", "/auth/two-step", { code: await code(-3) })).status, 403, "too old");
  const half = boss.cookie;
  const done = await boss.call("POST", "/auth/two-step", { code: await code() });
  assert.deepEqual([done.status, done.body.recoveryCodesLeft, /Max-Age/.test(done.set)], [200, 8, false]);
  assert.ok(!JSON.stringify(done.body).includes((await row()).totpSecret));
  assert.equal((await boss.call("GET", "/admin/overview")).status, 200);
  assert.equal((await fetch(`${base}/auth/me`, { headers: { cookie: half } })).status, 401);
  assert.equal((await u.call("POST", "/auth/two-step", { code: "123456" })).status, 401, "nothing to finish");

  // A lost phone. Each recovery code works once, also in small letters and without dashes.
  const spare = recoveryCodes[0].toLowerCase().replaceAll("-", "");
  await signIn();
  assert.equal((await boss.call("POST", "/auth/two-step", { code: spare })).status, 200);
  await signIn();
  assert.equal((await boss.call("POST", "/auth/two-step", { code: spare })).status, 403);
  const both = await Promise.all([1, 2].map(() => boss.call("POST", "/auth/two-step", { code: recoveryCodes[1] })));
  assert.equal(both.filter((r) => r.status === 200).length, 1, "also when sent twice at once");
  await signIn();
  await boss.call("POST", "/auth/two-step", { code: recoveryCodes[2] });
  assert.equal((await boss.call("DELETE", "/settings/two-step", { currentPassword: password, code: "000000" })).status, 403);
  assert.equal((await boss.call("DELETE", "/settings/two-step", { currentPassword: password, code: recoveryCodes[3] })).status, 204);
  assert.equal((await boss.call("GET", "/admin/overview")).status, 403, "closed again");
  const { totpSecret, totpOn, recoveryCodes: left } = await row();
  assert.deepEqual([totpSecret, totpOn, left], [null, false, []]);

  // Guessing.
  await prisma.user.update({ where: { email: boss.email }, data: { totpOn: true, totpSecret: rfc } });
  await signIn();
  for (let i = 0; i < 5; i++) assert.equal((await boss.call("POST", "/auth/two-step", { code: "wrong" })).status, 403);
  assert.equal((await boss.call("POST", "/auth/two-step", { code: await code() })).status, 429);
});

test("too many tries are refused per visitor, and an owner is not locked out by a stranger", async () => {
  const [owner, stranger] = [await newUser(), await newUser()];
  for (let i = 0; i < 10; i++) assert.equal((await stranger.call("POST", "/auth/login", { email: owner.email, password: "wrong" })).status, 401);
  assert.equal((await stranger.call("POST", "/auth/login", { email: owner.email, password })).status, 429);
  // Making up an earlier address does not help: only the last one, added by our own proxy, counts.
  stranger.ip = `1.2.3.4, ${stranger.ip}`;
  assert.equal((await stranger.call("POST", "/auth/login", { email: owner.email, password })).status, 429);
  assert.equal((await owner.call("POST", "/auth/login", { email: owner.email, password })).status, 200);

  const signups = [];
  for (let i = 0; i < 10; i++) signups.push((await stranger.call("POST", "/auth/signup", { name: "S", email: `many${i}@example.test`, password })).status);
  assert.deepEqual([signups[0], signups[9]], [201, 429], "the stranger's own signup counts too");
});

test("another website cannot make changes with a visitor's login", async () => {
  const u = await newUser();
  for (const [from, status] of [["cross-site", 403], ["same-site", 403], ["same-origin", 204]])
    assert.equal((await fetch(`${base}/alerts/read-all`, { method: "POST", headers: { cookie: u.cookie, "sec-fetch-site": from } })).status, status, from);
});

test("changing the email or password needs the current password", async () => {
  const u = await newUser();
  const profile = { name: "U", email: "moved@example.test", company: "C", website: "" };
  assert.equal((await u.call("PATCH", "/settings/profile", profile)).status, 400);
  assert.equal((await u.call("PATCH", "/settings/profile", { ...profile, currentPassword: "wrong" })).status, 403);
  assert.equal((await u.call("GET", "/auth/me")).body.email, u.email);
  assert.equal((await u.call("PATCH", "/settings/profile", { ...profile, currentPassword: password })).status, 200);

  const stolen = u.cookie;
  const newPassword = "another-password";
  assert.equal((await u.call("POST", "/settings/password", { currentPassword: "wrong", newPassword })).status, 403);
  assert.equal((await u.call("POST", "/settings/password", { currentPassword: password, newPassword: "short" })).status, 400);
  assert.equal((await u.call("POST", "/settings/password", { currentPassword: password, newPassword })).status, 204);
  assert.equal((await u.call("GET", "/auth/me")).status, 200, "this device stays logged in");
  assert.equal((await fetch(`${base}/auth/me`, { headers: { cookie: stolen } })).status, 401, "every other session ends");
  assert.equal((await u.call("POST", "/auth/login", { email: profile.email, password })).status, 401);
  assert.equal((await u.call("POST", "/auth/login", { email: profile.email, password: newPassword })).status, 200);
  assert.equal((await u.call("PATCH", "/settings/preferences", { quietStart: ["22:00"] })).status, 400);
});

const { mailer } = await import("../src/services/email.js");
let mails = [];
mailer.send = async (mail) => void mails.push(mail);
const mailTo = async (to, subject) => {
  for (let i = 0; i < 100; i++) {
    const mail = mails.findLast((m) => m.to === to && m.subject.includes(subject));
    if (mail) return mail;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error(`No email "${subject}" to ${to}`);
};
const tokenIn = (mail) => mail.text.match(/#([a-f0-9]{64})/)[1];

test("a forgotten password is reset once, by email, and ends every session", async () => {
  const [u, stranger] = [await newUser(), await newUser()];
  const session = u.cookie;
  const ask = (email) => stranger.call("POST", "/auth/forgot-password", { email });
  const replies = [await ask(u.email), await ask("nobody@example.test")];
  assert.deepEqual(replies.map((r) => [r.status, r.body]), [[204, null], [204, null]], "the reply does not show who has an account");
  const mail = await mailTo(u.email, "new Spikey password");
  assert.match(mail.text, /http:\/\/localhost:3000\/reset-password#/);
  const token = tokenIn(mail);
  assert.equal(await prisma.emailToken.count({ where: { tokenHash: token } }), 0, "only a hash is stored");

  const set = (body) => stranger.call("POST", "/auth/reset-password", body);
  assert.equal((await set({ token, password: "short" })).status, 400);
  assert.equal((await set({ token: "a".repeat(64), password: "brand-new-pass" })).status, 400);
  assert.equal((await stranger.call("POST", "/auth/confirm-email", { token })).status, 400, "a reset link cannot be used for something else");
  const both = await Promise.all([1, 2].map(() => set({ token, password: "brand-new-pass" })));
  assert.deepEqual(both.map((r) => r.status).sort(), [204, 400], "one use only");
  assert.equal((await fetch(`${base}/auth/me`, { headers: { cookie: session } })).status, 401);
  assert.equal((await u.call("POST", "/auth/login", { email: u.email, password: "brand-new-pass" })).status, 200);
  await mailTo(u.email, "password was changed");
  assert.ok(!mails.some((m) => m.to === "nobody@example.test"));

  assert.deepEqual([(await ask(u.email)).status, (await ask(u.email)).status, (await ask(u.email)).status], [204, 204, 429], "3 an hour");
});

test("an old reset link, or one for an earlier address or a suspended account, does nothing", async () => {
  const u = await newUser();
  const link = async () => {
    mails = [];
    await u.call("POST", "/auth/forgot-password", { email: u.email });
    return tokenIn(await mailTo(u.email, "new Spikey password"));
  };
  const reset = async (token) => (await u.call("POST", "/auth/reset-password", { token, password: "brand-new-pass" })).status;
  const where = { email: u.email };
  const first = await link();
  await prisma.emailToken.updateMany({ where: { ...where, kind: "reset" }, data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await reset(first), 400);
  const second = await link();
  await prisma.user.update({ where, data: { suspended: true } });
  assert.equal(await reset(second), 400);
  await prisma.user.update({ where, data: { suspended: false } });
  const third = await link();
  await prisma.user.update({ where, data: { email: "elsewhere@example.test" } });
  assert.equal(await reset(third), 400);
});

test("an email address is confirmed by its link, and again after it changes", async () => {
  const u = await newUser();
  const verified = async () => (await u.call("GET", "/auth/me")).body.emailVerified;
  assert.equal(await verified(), false);
  assert.equal((await u.call("POST", "/auth/confirm-email", { token: tokenIn(await mailTo(u.email, "Confirm your email")) })).status, 204);
  assert.equal(await verified(), true);
  assert.equal((await u.call("POST", "/auth/resend-confirmation")).status, 409);
  await u.call("PATCH", "/settings/profile", { name: "U", email: "u-new@example.test", company: "C", website: "", currentPassword: password });
  assert.equal(await verified(), false);
  await mailTo(u.email, "email address was changed");
  await mailTo("u-new@example.test", "Confirm your email");
});

test("every private route needs a login", async () => {
  for (const path of ["/dashboard", "/business", "/competitors", "/insights", "/agents", "/reports", "/alerts", "/billing/quote", "/settings/team", "/research"]) assert.equal((await fetch(base + path)).status, 401, path);
});

test("one user cannot read or change another user's data", async () => {
  const [a, b] = [await newUser({ sample: true }), await newUser({ sample: true })];
  const agent = (await a.call("GET", "/agents")).body.agents[0].id;
  const insight = (await a.call("GET", "/insights")).body[0].id;
  const report = (await a.call("GET", "/reports")).body[0].id;
  for (const [method, path, body] of [["GET", `/agents/${agent}`], ["PATCH", `/agents/${agent}`, { active: false }], ["DELETE", `/agents/${agent}`], ["PATCH", `/insights/${insight}`, { done: true }], ["GET", `/reports/${report}`], ["POST", `/reports/${report}/read`]])
    assert.equal((await b.call(method, path, body)).status, 404, `${method} ${path}`);
  await b.call("POST", "/alerts/read-all");
  assert.equal((await a.call("GET", "/dashboard")).body.alerts.unread, 3);
  assert.equal((await a.call("GET", `/agents/${agent}`)).body.active, true);
});

test("the dashboard follows insights and alerts", async () => {
  const u = await newUser({ sample: true });
  const threat = (await u.call("GET", "/insights")).body.find((i) => i.type === "Threat");
  assert.equal((await u.call("PATCH", `/insights/${threat.id}`, { done: true })).status, 204);
  await u.call("POST", "/alerts/read-all");
  const { body } = await u.call("GET", "/dashboard");
  assert.deepEqual(body.alerts, { unread: 0, needAction: 0 });
  assert.ok(!body.actions.some((a) => a.id === threat.id));
});

test("social accounts: only for platforms with a key, and only on your own competitors", async () => {
  const { env } = await import("../src/config/env.js");
  const mine = env.youtubeKey;
  const [u, other] = [await newUser({ sample: true }), await newUser()];
  const agent = { name: "F", tracks: ["Followers"], competitors: ["Acme Logistics"] };
  const path = "/competitors/acme-logistics";
  try {
    env.youtubeKey = undefined;
    assert.equal((await u.call("POST", "/agents", agent)).status, 400, "nothing to count with");
    assert.deepEqual((await u.call("GET", path)).body.accounts, []);
    env.youtubeKey = "test";
    assert.deepEqual((await u.call("GET", "/agents")).body.platforms, ["YouTube"]);
    assert.equal((await other.call("PUT", `${path}/social`, { youtube: "@acme" })).status, 404);
    assert.equal((await u.call("PUT", `${path}/social`, { youtube: "https://evil.example/@acme" })).status, 400);
    assert.equal((await u.call("PUT", `${path}/social`, { youtube: "youtube.com/@acme", instagram: "ignored" })).status, 204);
    const { accounts, social } = (await u.call("GET", path)).body;
    assert.deepEqual([accounts.map((a) => [a.id, a.handle, a.url, a.latest]), social], [[["youtube", "@acme", "https://www.youtube.com/@acme", null]], undefined]);
    assert.equal((await u.call("PUT", `${path}/social`, { youtube: "" })).status, 204);
    assert.equal((await u.call("GET", path)).body.accounts[0].handle, "");
  } finally {
    env.youtubeKey = mine;
  }
});

test("competitors can be added once and removed", async () => {
  const u = await newUser();
  const { status, body } = await u.call("POST", "/competitors", { name: "Zoom Cargo", site: "https://zoom.example/" });
  assert.deepEqual([status, body.slug, body.site, body.detail], [201, "zoom-cargo", "zoom.example", null]);
  assert.equal((await u.call("POST", "/competitors", { name: "zoom cargo", site: "z.example" })).status, 409);
  assert.equal((await u.call("DELETE", "/competitors/zoom-cargo")).status, 204);
  assert.equal((await u.call("GET", "/competitors/zoom-cargo")).status, 404);
  for (const site of ["not a site", "localhost", "https://user:pw@evil.example"]) assert.equal((await u.call("POST", "/competitors", { name: "Bad", site })).status, 400, site);
  for (const n of [1, 2, 3]) assert.equal((await u.call("POST", "/competitors", { name: `C${n}`, site: `c${n}.example` })).status, 201);
  assert.equal((await u.call("POST", "/competitors", { name: "C4", site: "c4.example" })).status, 403, "Free tracks 3");
});

test("agents: validation, plan limit, and the add-on that raises it", async () => {
  const free = await newUser();
  await free.call("POST", "/competitors", { name: "RouteWise", site: "routewise.io" });
  assert.equal((await free.call("POST", "/agents", { name: "W", tracks: ["Pricing"], competitors: ["RouteWise"] })).status, 403, "no agents on Free");
  const u = await newUser({ sample: true });
  const agent = { name: "Watcher", tracks: ["Pricing"], competitors: ["RouteWise"] };
  assert.equal((await u.call("POST", "/agents", { ...agent, tracks: ["Secrets"] })).status, 400);
  assert.equal((await u.call("POST", "/agents", { ...agent, competitors: [] })).status, 400);
  assert.equal((await u.call("POST", "/agents", { name: "No tracks" })).status, 400);
  const { body } = await u.call("POST", "/agents", agent);
  assert.equal((await u.call("GET", `/agents/${body.id}`)).body.name, "Watcher");
  assert.equal((await u.call("POST", "/agents", agent)).status, 403, "5 of 5 used");
  assert.equal((await u.call("POST", "/billing/orders", { addOns: ["agents"] })).status, 201);
  assert.equal((await u.call("POST", "/agents", agent)).status, 201);
});

test("prices are worked out on the server", async () => {
  const u = await newUser();
  const q = async (s) => (await u.call("GET", `/billing/quote?${s}`)).body;
  assert.deepEqual([(await q("addOns=agents&code=xmas50")).today, (await q("addOns=agents&code=xmas50")).monthly], [2298, 3798]);
  assert.equal((await q("")).today, 2999);
  assert.equal((await q("addOns=agents,agents")).today, 3798, "a repeated add-on is charged once");
  assert.equal((await u.call("POST", "/billing/orders", { addOns: ["agents"] })).status, 409, "add-ons need a paid plan");
  assert.equal((await u.call("POST", "/billing/orders", { plan: "gold" })).status, 400);
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro", expected: 1 })).status, 409, "the price they saw must still be right");
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro", code: "NOPE" })).status, 409);
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro", addOns: ["deep-dive"] })).status, 400, "nothing is delivered for it yet");
  const order = await u.call("POST", "/billing/orders", { plan: "pro", addOns: [], code: "XMAS50", expected: 1499 });
  assert.deepEqual([order.status, order.body.amount], [201, 1499]);
  assert.equal((await u.call("POST", "/billing/orders", { plan: "pro" })).status, 409, "no double charge");
  assert.equal((await u.call("GET", "/auth/me")).body.plan, "pro");
});

test("onboarding answers and settings are saved", async () => {
  const [u, other] = [await newUser(), await newUser()];
  await u.call("PATCH", "/business/answers", { website: "https://new.example", goals: ["Raise prices"] });
  await u.call("PATCH", "/business/answers", { regions: ["USA"] });
  const { site, goals, regions } = (await u.call("GET", "/business")).body;
  assert.deepEqual({ site, goals, regions }, { site: "new.example", goals: ["Raise prices"], regions: ["USA"] });
  assert.equal((await u.call("PATCH", "/settings/preferences", { alertSlack: true, quietStart: "21:30" })).body.alertSlack, true);
  assert.equal((await u.call("PATCH", "/settings/preferences", { isAdmin: true })).status, 400);
  assert.equal((await u.call("PATCH", "/settings/preferences", { quietStart: "25:00" })).status, 400);
  const profile = { name: "New Name", email: u.email, company: "New Co", website: "" };
  assert.equal((await u.call("PATCH", "/settings/profile", { ...profile, email: other.email, currentPassword: password })).status, 409);
  assert.equal((await u.call("PATCH", "/settings/profile", profile)).body.company, "New Co");
});

test("simultaneous requests cannot double-buy, pass a limit or lose a change", async () => {
  const [u, free] = [await newUser({ sample: true }), await newUser()];
  const statuses = async (n, call) => (await Promise.all(Array.from({ length: n }, (_, i) => call(i)))).map((r) => r.status).sort();
  assert.deepEqual(await statuses(3, () => u.call("POST", "/agents", { name: "A", tracks: ["Pricing"], competitors: ["Dropzy"] })), [201, 403, 403]);
  assert.deepEqual(await statuses(3, () => free.call("POST", "/billing/orders", { plan: "pro" })), [201, 409, 409]);
  await Promise.all(["alertSlack", "reportSlack", "dailyDigest"].map((key) => u.call("PATCH", "/settings/preferences", { [key]: true })));
  const { preferences } = (await u.call("GET", "/auth/me")).body;
  assert.deepEqual([preferences.alertSlack, preferences.reportSlack, preferences.dailyDigest], [true, true, true]);
});

test("admin: hidden from others, changes plans, suspends accounts", async () => {
  const [admin, other, u] = [await newUser(), await newUser(), await newUser()];
  const id = async (user) => (await user.call("GET", "/auth/me")).body.id;
  const [adminId, otherId, userId] = [await id(admin), await id(other), await id(u)];
  await prisma.user.updateMany({ where: { id: { in: [adminId, otherId] } }, data: { isAdmin: true, totpOn: true } });

  for (const [method, path, body] of [["GET", "/admin/overview"], ["GET", "/admin/users"], ["PATCH", `/admin/users/${userId}`, { plan: "business" }]]) assert.equal((await u.call(method, path, body)).status, 404, path);
  await u.call("PATCH", "/settings/profile", { name: "U", email: u.email, company: "C", website: "", isAdmin: true, isSuperAdmin: true });
  assert.equal((await u.call("GET", "/auth/me")).body.isAdmin, false, "nobody can make themselves admin");

  const { users, total } = (await admin.call("GET", `/admin/users?q=${u.email.toUpperCase()}`)).body;
  assert.deepEqual([total, users[0].id, users[0].plan], [1, userId, "free"]);
  assert.ok(!JSON.stringify(users).includes("asswordHash"));
  assert.ok((await admin.call("GET", "/admin/overview")).body.users.total >= 3);

  await prisma.user.update({ where: { id: userId }, data: { plan: "pro", addOns: ["agents"] } });
  assert.equal((await admin.call("PATCH", `/admin/users/${userId}`, { plan: "free" })).status, 204);
  assert.deepEqual((await u.call("GET", "/auth/me")).body.addOns, [], "add-ons need a paid plan");
  for (const body of [{ plan: "gold" }, { isAdmin: true }, {}, { suspended: "yes" }]) assert.equal((await admin.call("PATCH", `/admin/users/${userId}`, body)).status, 400);
  assert.equal((await admin.call("PATCH", "/admin/users/999999", { plan: "pro" })).status, 404);
  for (const target of [adminId, otherId]) assert.equal((await admin.call("PATCH", `/admin/users/${target}`, { suspended: true })).status, 403, "admins cannot be suspended");

  assert.equal((await admin.call("PATCH", `/admin/users/${userId}`, { suspended: true })).status, 204);
  assert.equal((await u.call("GET", "/auth/me")).status, 401, "logged out at once");
  assert.equal((await u.call("POST", "/auth/login", { email: u.email, password })).status, 403);
  await admin.call("PATCH", `/admin/users/${userId}`, { suspended: false });
  assert.equal((await u.call("POST", "/auth/login", { email: u.email, password })).status, 200);
});

test("admin: prices, limits and promo codes take effect at once and are recorded", async () => {
  const [admin, u, late] = [await newUser(), await newUser(), await newUser()];
  await prisma.user.update({ where: { email: admin.email }, data: { isAdmin: true, isSuperAdmin: true, totpOn: true } });
  const visitor = async () => (await fetch(`${base}/catalog`)).json();
  const { plans, addOns, promos } = (await admin.call("GET", "/admin/catalog")).body;
  const free = plans.find((p) => p.id === "free");
  const pro = plans.find((p) => p.id === "pro");
  assert.equal((await u.call("GET", "/admin/catalog")).status, 404);
  assert.ok(!JSON.stringify(await visitor()).includes("dailyCalls"));
  assert.equal((await visitor()).plans.find((p) => p.id === "pro").salePrice, 1499);

  try {
    assert.equal((await admin.call("PUT", "/admin/plans/pro", { ...pro, price: 4001 })).status, 204);
    assert.equal((await u.call("GET", "/billing/quote")).body.today, 4001);
    assert.equal((await admin.call("PUT", "/admin/plans/free", { ...free, competitors: 1 })).status, 204);
    assert.equal((await u.call("POST", "/competitors", { name: "A", site: "a.example" })).status, 201);
    assert.equal((await u.call("POST", "/competitors", { name: "B", site: "b.example" })).status, 403);
    for (const bad of [{ price: -1 }, { price: 1.5 }, { price: "5" }, { dailyCalls: 3 }, { competitors: 0 }, { features: "x" }]) assert.equal((await admin.call("PUT", "/admin/plans/pro", { ...pro, ...bad })).status, 400, JSON.stringify(bad));
    assert.equal((await admin.call("PUT", "/admin/plans/free", { ...free, price: 5 })).status, 400, "Free stays free");

    const pack = addOns.find((a) => a.id === "agents");
    await admin.call("PUT", "/admin/add-ons/agents", { ...pack, active: false });
    assert.equal((await u.call("GET", "/billing/quote?addOns=agents")).status, 400, "not on sale");

    const promo = { code: "diwali-20", label: "Diwali", percent: 20, months: 1, plans: ["pro"], endsOn: null, maxUses: 1, active: true, featured: true };
    assert.equal((await admin.call("POST", "/admin/promos", promo)).status, 201);
    assert.equal((await admin.call("POST", "/admin/promos", promo)).status, 409);
    assert.equal((await visitor()).promo.code, "DIWALI-20");
    assert.equal(await prisma.promo.count({ where: { featured: true } }), 1);
    const buys = await Promise.all([u, late].map((x) => x.call("POST", "/billing/orders", { plan: "pro", code: "Diwali-20" })));
    assert.deepEqual(buys.map((b) => b.status).sort(), [201, 409], "one use only");
    assert.equal(buys.find((b) => b.status === 201).body.amount, 3200);
    assert.equal((await visitor()).promo, null, "a used-up offer is not advertised");
    assert.equal((await admin.call("PUT", "/admin/promos/DIWALI-20", { ...promo, maxUses: null, endsOn: "2020-01-01" })).status, 204);
    assert.equal((await late.call("GET", "/billing/quote?code=DIWALI-20")).body.promo, null, "expired");
    assert.equal((await admin.call("PUT", "/admin/promos/DIWALI-20", { ...promo, percent: 101 })).status, 400);
    assert.equal((await admin.call("PUT", "/admin/promos/DIWALI-20", { ...promo, endsOn: "2026-02-31x" })).status, 400);
    assert.equal((await admin.call("DELETE", "/admin/promos/DIWALI-20")).status, 204);
  } finally {
    for (const { id, ...p } of plans) await prisma.planConfig.update({ where: { id }, data: p });
    for (const { id, ...a } of addOns) await prisma.addOn.update({ where: { id }, data: a });
    await prisma.promo.deleteMany({ where: { code: "DIWALI-20" } });
    await prisma.promo.update({ where: { code: "XMAS50" }, data: { featured: promos.find((p) => p.code === "XMAS50").featured } });
  }
  const { entries } = (await admin.call("GET", "/admin/history")).body;
  assert.ok(entries.some((e) => e.action === "Changed pro plan" && e.detail === "price: 2999 to 4001" && e.admin === "Test User"));
});

test("admin: opens an account as the customer, and deletes one", async () => {
  const [admin, other, u] = [await newUser(), await newUser(), await newUser()];
  const id = async (user) => (await user.call("GET", "/auth/me")).body.id;
  const [adminId, otherId, userId] = [await id(admin), await id(other), await id(u)];
  await prisma.user.updateMany({ where: { id: { in: [adminId, otherId] } }, data: { isAdmin: true, isSuperAdmin: true, totpOn: true } });
  await u.call("POST", "/billing/orders", { plan: "pro" });

  assert.equal((await u.call("POST", `/admin/users/${adminId}/view`)).status, 404);
  assert.equal((await admin.call("POST", `/admin/users/${otherId}/view`)).status, 403, "not another admin");
  assert.equal((await admin.call("POST", "/auth/stop-viewing")).status, 400);
  const own = admin.cookie;
  assert.equal((await admin.call("POST", `/admin/users/${userId}/view`)).status, 204);
  const me = (await admin.call("GET", "/auth/me")).body;
  assert.deepEqual([me.id, me.viewedBy], [userId, "Test User"]);
  assert.equal((await admin.call("GET", "/admin/overview")).status, 404, "no admin rights while viewing");
  assert.equal((await admin.call("PATCH", "/settings/profile", { name: "X", email: "x@example.test", company: "X" })).status, 403);
  assert.equal((await admin.call("POST", "/billing/orders", { addOns: ["report"] })).status, 403);
  await prisma.user.update({ where: { id: adminId }, data: { isAdmin: false } });
  assert.equal((await admin.call("GET", "/auth/me")).status, 401, "access ends with the admin role");
  await prisma.user.update({ where: { id: adminId }, data: { isAdmin: true, totpOn: true } });
  assert.equal((await admin.call("POST", "/auth/stop-viewing")).status, 204);
  assert.equal((await admin.call("GET", "/auth/me")).body.id, adminId);
  assert.notEqual(admin.cookie, own);

  assert.equal((await admin.call("GET", `/admin/users/${userId}`)).body.history[0].action, "Opened account as customer");
  assert.equal((await admin.call("DELETE", `/admin/users/${userId}`, { email: "wrong@example.test" })).status, 400);
  assert.equal((await admin.call("DELETE", `/admin/users/${otherId}`, { email: other.email })).status, 403);
  assert.equal((await admin.call("DELETE", `/admin/users/${userId}`, { email: u.email })).status, 204);
  assert.equal((await u.call("GET", "/auth/me")).status, 401);
  assert.equal((await admin.call("GET", `/admin/users/${userId}`)).status, 404);
  const { orders } = (await admin.call("GET", "/admin/overview")).body;
  assert.deepEqual([orders[0].user, orders[0].amount], [null, 2999], "the order is kept without a name");
  assert.ok(!JSON.stringify((await admin.call("GET", "/admin/history")).body).includes(u.email));
});

test("admin: only super admins control prices, deletions and who is an admin", async () => {
  const [boss, second, staff, u] = [await newUser(), await newUser(), await newUser(), await newUser()];
  const id = async (user) => (await user.call("GET", "/auth/me")).body.id;
  const [bossId, userId] = [await id(boss), await id(u)];
  await prisma.user.update({ where: { id: bossId }, data: { isAdmin: true, isSuperAdmin: true, totpOn: true } });
  const give = (by, to, role, currentPassword = password) => by.call("PUT", "/admin/admins", { email: to.email, role, currentPassword });
  const login = (user) => user.call("POST", "/auth/login", { email: user.email, password });

  assert.equal((await give(u, u, "super")).status, 404);
  assert.equal((await give(boss, staff, "admin", "wrong-password")).status, 403);
  assert.equal((await give(boss, staff, "owner")).status, 400);
  assert.equal((await give(boss, { email: "nobody@example.test" }, "admin")).status, 404);
  assert.equal((await give(boss, staff, "admin")).status, 204);
  assert.equal((await staff.call("GET", "/auth/me")).status, 401, "has to log in again");
  await mailTo(staff.email, "admin access was changed");
  await login(staff);
  assert.equal((await staff.call("GET", "/admin/overview")).status, 403, "two-step login first");
  const withPhone = (user) => prisma.user.update({ where: { email: user.email }, data: { totpOn: true, totpSecret: "00" } });
  await withPhone(staff);

  assert.equal((await staff.call("GET", "/admin/overview")).status, 200);
  assert.equal((await staff.call("PATCH", `/admin/users/${userId}`, { plan: "pro" })).status, 204);
  for (const [method, path, body] of [["GET", "/admin/admins"], ["GET", "/admin/catalog"], ["PUT", "/admin/plans/pro", { price: 1 }], ["PUT", "/admin/add-ons/agents", {}], ["POST", "/admin/promos", {}], ["DELETE", "/admin/promos/XMAS50"], ["DELETE", `/admin/users/${userId}`, { email: u.email }], ["PATCH", `/admin/users/${bossId}`, { plan: "free" }]])
    assert.equal((await staff.call(method, path, body)).status, 403, `${method} ${path}`);
  assert.equal((await give(staff, staff, "super")).status, 403);

  assert.equal((await give(boss, boss, "none")).status, 409, "nobody can lock everyone out");
  assert.equal((await give(boss, second, "super")).status, 204);
  await login(second);
  await withPhone(second);
  const removals = await Promise.all([give(boss, second, "none"), give(second, boss, "none")]);
  assert.equal(removals.filter((r) => r.status === 204).length, 1, "not both at once");
  const left = removals[0].status === 204 ? boss : second;
  const { body: list } = await left.call("GET", "/admin/admins");
  assert.ok(list.some((a) => a.email === left.email && a.isSuperAdmin) && !JSON.stringify(list).includes("asswordHash"));
  assert.equal((await give(left, staff, "none")).status, 204);
  assert.equal((await prisma.user.findUnique({ where: { email: staff.email } })).totpSecret, null, "a way back in for someone who lost everything");
  await login(staff);
  assert.equal((await staff.call("GET", "/admin/overview")).status, 404);
});

test("ids that are not numbers are 404", async () => {
  const u = await newUser();
  for (const id of ["abc", "99999999999", "1.5"]) assert.equal((await u.call("GET", `/agents/${id}`)).status, 404, id);
});

test("bad requests get a clear 4xx, not a crash", async () => {
  const res = await fetch(`${base}/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: "{bad" });
  assert.deepEqual([res.status, await res.json()], [400, { error: "The request is not valid JSON." }]);
  for (const body of ["null", "[]", '"x"']) assert.equal((await fetch(`${base}/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body })).status, 400, body);
});
