import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { after, afterEach, test } from "node:test";
import { fake } from "./fake-gemini.js";

// Its own database, so that it can run at the same time as the other test file.
const url = new URL(process.env.DATABASE_URL);
url.pathname += "_research_test";
process.env.DATABASE_URL = url.href;
process.env.GEMINI_API_KEY = "test-key";
execSync("npx prisma migrate deploy", { stdio: "pipe" });
const { prisma } = await import("../src/db/index.js");
const { env } = await import("../src/config/env.js");
const { createAccount } = await import("../src/services/accounts.js");
const { start } = await import("../src/services/research.js");
const { clean, int, list, obj, oneOf, str } = await import("../src/services/ai.js");
const Job = await import("../src/models/research-job.js");
await prisma.user.deleteMany();

after(() => prisma.$disconnect());
afterEach(() => Object.assign(fake, { requests: [], suggestions: null, facts: null, changes: null, unreadable: [], status: 200, delay: 0 }));

let n = 0;
const newUser = (extra) => createAccount({ name: "T", email: `r${++n}@example.test`, password: "a-test-password" }, { website: "mine.example", ...extra });
async function finished(userId, request) {
  const { id } = await start(userId, request);
  for (;;) {
    const job = await Job.find(userId, id);
    if (job.status !== "running") return job;
    await new Promise((r) => setTimeout(r, 20));
  }
}
const competitors = (userId) => prisma.competitor.findMany({ where: { userId }, orderBy: { slug: "asc" } });

test("a full run fills an empty account, up to the plan limit, with sources that were really read", async () => {
  fake.unreadable = ["rival2.example"];
  fake.suggestions = [["Mine again", "www.mine.example"], ["Rival 1", "rival1.example"], ["Rival One", "https://rival1.example/x"], ["Rival 2", "rival2.example"], ["Broken", "not a site"], ["Rival 3", "rival3.example"], ["Rival 4", "rival4.example"], ["Rival 5", "rival5.example"]].map(([name, site]) => ({ name, site, type: "Direct" }));
  const { id } = await newUser();
  assert.deepEqual(await finished(id, { kind: "full" }).then(({ status, progress, error }) => ({ status, progress, error })), { status: "done", progress: 100, error: null });

  const saved = await competitors(id);
  assert.equal(saved.length, 3, "Free tracks 3");
  assert.ok(saved.every((c) => ["Rival 1", "Rival 3", "Rival 4", "Rival 5"].includes(c.name)));
  assert.deepEqual(saved[0].sources, ["https://rival1.example", "https://rival1.example/about"], "the pricing page could not be opened");

  const user = await prisma.user.findUnique({ where: { id }, include: { workspace: true, insights: true } });
  assert.equal(user.company, "Example companyName");
  assert.deepEqual(user.workspace.comparison.rows, [{ label: "Open API", cells: [false, true, true, true] }]);
  assert.equal(user.workspace.profile.marketPosition, 60);
  assert.deepEqual(user.insights[0].sources, ["https://mine.example", "https://mine.example/about"], "a source that does not exist is dropped");
  assert.ok(fake.requests.every((r) => r.store === false && !r.tools?.some((t) => t.type === "google_search")));
});

test("a second run refreshes competitors and keeps finished insights", async () => {
  const { id } = await newUser();
  await finished(id, { kind: "full" });
  const before = await competitors(id);
  await prisma.insight.updateMany({ where: { userId: id }, data: { done: true } });
  await finished(id, { kind: "full" });
  const later = await competitors(id);
  assert.deepEqual(later.map((c) => c.id), before.map((c) => c.id));
  assert.ok(later[0].researchedAt > before[0].researchedAt);
  assert.deepEqual((await prisma.insight.findMany({ where: { userId: id } })).map((i) => i.done).sort(), [false, true]);
});

test("one added competitor", async () => {
  const { id } = await newUser();
  await prisma.competitor.create({ data: { userId: id, name: "Zoom", slug: "zoom", site: "zoom.example" } });
  fake.unreadable = ["zoom.example"];
  assert.match((await finished(id, { kind: "competitor", slug: "zoom" })).error, /could not open zoom\.example/);
  fake.unreadable = [];
  assert.equal((await finished(id, { kind: "competitor", slug: "zoom" })).status, "done");
  assert.equal((await competitors(id))[0].overlap, 60);
  await assert.rejects(start(id, { kind: "competitor", slug: "nope" }), { status: 404 });
});

test("one run at a time, a daily limit, and a clear reason when it cannot start", async () => {
  const { id } = await newUser();
  fake.delay = 50;
  const tries = await Promise.allSettled([1, 2, 3].map(() => start(id, { kind: "full" })));
  assert.deepEqual(tries.map((t) => t.reason?.status ?? 202).sort(), [202, 409, 409]);
  while (await Job.isRunning(id, ["full"], prisma)) await new Promise((r) => setTimeout(r, 20));
  await prisma.researchJob.updateMany({ where: { userId: id }, data: { calls: 19 } });
  await assert.rejects(start(id, { kind: "full" }), { status: 429 });

  await assert.rejects(start((await newUser({ website: "" })).id, { kind: "full" }), { status: 400 });
  const key = env.geminiKey;
  env.geminiKey = "";
  await assert.rejects(start(id, { kind: "full" }), { status: 503, message: /GEMINI_API_KEY/ });
  env.geminiKey = key;
});

test("a provider failure ends the job, costs nothing, and leaves saved data alone", async () => {
  const { id } = await newUser();
  await finished(id, { kind: "full" });
  const before = await competitors(id);
  fake.status = 403;
  const job = await finished(id, { kind: "full" });
  assert.deepEqual([job.status, job.error], ["failed", "AI research is unavailable right now. We have logged the problem."]);
  assert.equal((await prisma.researchJob.findUnique({ where: { id: job.id } })).calls, 0);
  assert.deepEqual(await competitors(id), before);
});

test("AI answers are checked against the schema", () => {
  const schema = obj({ name: str(), score: int(0, 100), kind: oneOf("A", "B"), tags: list(str(), 2) });
  assert.deepEqual(clean({ name: " x\0 ", score: 400, kind: "A", tags: ["1", "2", "3"], extra: 1 }, schema), { name: "x", score: 100, kind: "A", tags: ["1", "2"] });
  for (const bad of [null, {}, { name: "x", score: 1, kind: "C", tags: [] }, { name: "x", score: "1", kind: "A", tags: [] }]) assert.throws(() => clean(bad, schema), { status: 502 });
});

// ---- scheduled agents
const { runDue } = await import("../src/services/agents.js");
const { nextRun, until, dayGroup } = await import("../src/utils/when.js");
const Agent = await import("../src/models/agent.js");
const Alert = await import("../src/models/alert.js");

const price = (now, was = "") => ({ topic: "Pricing", title: `Acme price is ${now}`, was, now, page: "https://www.acme.example/about/" });
const fact = (text, topic = "Pricing") => ({ topic, fact: text });
/** A Pro user with competitors and one agent per entry of `agents`. */
async function watcher(rivals, agents, extra) {
  const { id } = await newUser({ plan: "pro", ...extra });
  await prisma.competitor.createMany({ data: rivals.map((name) => ({ userId: id, name, slug: name.toLowerCase(), site: `${name.toLowerCase()}.example` })) });
  for (const a of agents) await Agent.create(id, { name: "Watcher", tracks: ["Pricing"], competitors: rivals, ...a });
  return id;
}
const dueAgain = (userId) => prisma.agent.updateMany({ where: { userId }, data: { nextRunAt: new Date(Date.now() - 1000) } });
const agentsOf = (userId) => prisma.agent.findMany({ where: { userId }, orderBy: { id: "asc" } });

test("an agent records a starting point, then alerts only on real changes", async () => {
  const id = await watcher(["Acme"], [{ tracks: ["Pricing", "Website"] }]);
  Object.assign(fake, { facts: [fact("Pro costs Rs 100")], changes: [price("Rs 100")] });
  await runDue();
  assert.equal((await Alert.list(id)).length, 0, "everything is new on the first look");
  let [agent] = await agentsOf(id);
  assert.deepEqual([agent.checks, agent.lastError, agent.nextRunAt > new Date()], [1, null, true]);
  await runDue();
  assert.equal(fake.requests.length, 1, "it is not its turn yet");

  await dueAgain(id);
  fake.changes = [price("Rs 80", "Rs 100"), price("rs  100", "Rs 100"), price("")];
  await runDue();
  assert.match(fake.requests[1].input, /Pro costs Rs 100/, "the AI sees what was there before");
  const [alert, ...rest] = await Alert.list(id);
  assert.equal(rest.length, 0, "same value or no value is not a change");
  assert.deepEqual([alert.title, alert.detail, alert.tag, alert.day, alert.time, alert.slug, alert.source, alert.isRead], ["Acme price is Rs 80", "Rs 100 → Rs 80", "Pricing", "TODAY", "Just now", "acme", "https://acme.example/about", false]);

  await dueAgain(id);
  await runDue();
  assert.match(fake.requests[2].input, /alreadyReported":\["Acme price is Rs 80/);
  const shown = await Agent.find(id, agent.id);
  assert.deepEqual([shown.checks, shown.lastCheck, shown.history[0].detail], [3, "Just now", "Rs 100 → Rs 80"]);
  await Agent.remove(id, agent.id);
  assert.equal((await Alert.list(id)).length, 0, "its history goes with it");
});

test("a price that could not be read before is not called a change", async () => {
  const id = await watcher(["Acme"], [{}]);
  Object.assign(fake, { facts: [], changes: [] });
  await runDue();
  await dueAgain(id);
  Object.assign(fake, { facts: [fact("Pro costs Rs 100")], changes: [price("Rs 100")] });
  await runDue();
  assert.equal((await Alert.list(id)).length, 0);
});

test("a competitor is read once for all agents, and each change is told once", async () => {
  const id = await watcher(["Acme", "Beta"], [{}, { tracks: ["Pricing", "Hiring"], competitors: ["Acme"] }, { active: false }]);
  Object.assign(fake, { facts: [fact("Pro costs Rs 100"), fact("3 open roles", "Hiring")], changes: [] });
  await Promise.all([runDue(), runDue()]);
  assert.equal(fake.requests.length, 2, "two competitors, two requests, even when started twice");
  await dueAgain(id);
  fake.changes = [price("Rs 80", "Rs 100"), { topic: "Hiring", title: "Hiring 9", was: "3", now: "9", page: "" }];
  await runDue();
  const alerts = (await Alert.list(id)).filter((a) => a.competitor === "Acme");
  assert.deepEqual(alerts.map((a) => a.tag).sort(), ["Growth", "Pricing"]);
  assert.deepEqual((await agentsOf(id)).map((a) => a.checks), [2, 2, 0], "a paused agent does not run");
});

test("agents respect the plan, the daily limit and suspended accounts", async () => {
  fake.changes = [];
  const free = await watcher(["Acme"], [{}], { plan: "free" });
  const suspended = await watcher(["Acme"], [{}], { suspended: true });
  await runDue();
  assert.equal(fake.requests.length, 0);
  assert.match((await agentsOf(free))[0].lastError, /plan includes 0 agents/);
  assert.equal((await agentsOf(suspended))[0].lastRunAt, null);

  const id = await watcher(["Acme", "Beta", "Cedar"], [{}]);
  await prisma.researchJob.create({ data: { userId: id, kind: "full", status: "done", calls: 58 } });
  await runDue();
  assert.equal(fake.requests.length, 2, "60 a day on Pro");
  assert.match((await agentsOf(id))[0].lastError, /limit was reached before 1 /);
  await prisma.researchJob.deleteMany({ where: { userId: id } });
  await prisma.researchJob.create({ data: { userId: id, kind: "full", status: "done", calls: 59 } });
  await dueAgain(id);
  await runDue();
  assert.match(fake.requests[2].input, /Cedar/, "the one that was left out goes first");
});

test("failures are shown, and only an outage is tried again within the hour", async () => {
  fake.changes = [];
  const id = await watcher(["Acme", "Beta"], [{}, { competitors: ["Gone"] }]);
  fake.unreadable = ["beta.example"];
  await runDue();
  let [one, two] = await agentsOf(id);
  assert.deepEqual([one.lastError, one.checks], ["Could not check Beta.", 1]);
  assert.match(two.lastError, /nothing to check/);

  await dueAgain(id);
  fake.status = 403;
  await runDue();
  [one] = await agentsOf(id);
  assert.match(one.lastError, /did not answer/);
  assert.ok(one.nextRunAt - Date.now() < 61 * 60 * 1000);
  assert.equal(one.checks, 1);
  assert.equal(await Job.callsToday(id, prisma), 2, "a failed request costs nothing");
});

test("agents run at 9:00 in India", () => {
  const at = (text) => new Date(text);
  assert.equal(nextRun("Daily", at("2026-12-26T03:29:00Z")).toISOString(), "2026-12-26T03:30:00.000Z");
  assert.equal(nextRun("Daily", at("2026-12-26T03:30:00Z")).toISOString(), "2026-12-27T03:30:00.000Z");
  assert.equal(nextRun("Weekly", at("2026-12-26T10:00:00Z")).toISOString(), "2026-12-28T03:30:00.000Z", "Monday");
  assert.equal(until(at("2026-12-27T03:30:00Z"), at("2026-12-26T19:00:00Z")), "Today, 09:00", "already the 27th in India");
  assert.equal(dayGroup(at("2026-12-26T18:00:00Z"), at("2026-12-26T19:00:00Z")), "YESTERDAY");
});

test("new alerts are emailed once, only to a confirmed address that wants them", async () => {
  const { mailer, emailAlerts } = await import("../src/services/email.js");
  const sent = [];
  let broken = false;
  mailer.send = async (mail) => {
    if (broken) throw new Error("down");
    sent.push(mail);
  };
  const id = await watcher(["Acme"], [{}]);
  const user = (data) => prisma.user.update({ where: { id }, data });
  const alert = (title, extra) => prisma.alert.create({ data: { userId: id, title, agent: "Watcher", tag: "Pricing", competitor: "Acme", detail: "Rs 100 → Rs 80", source: "https://acme.example/pricing", createdAt: new Date(), ...extra } });
  await alert("Acme <b>cut</b> its price");
  await alert("Old news", { createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000) });
  await emailAlerts(id);
  assert.equal(sent.length, 0, "not confirmed");
  await user({ emailVerifiedAt: new Date(), preferences: { alertEmail: false } });
  await emailAlerts(id);
  assert.equal(sent.length, 0, "switched off");

  await user({ preferences: {} });
  broken = true;
  await assert.rejects(emailAlerts(id));
  broken = false;
  await emailAlerts(id);
  await emailAlerts(id);
  assert.equal(sent.length, 1, "sent on the next try, and once");
  assert.equal(sent[0].subject, "Acme <b>cut</b> its price");
  assert.ok(!sent[0].html.includes("<b>cut") && !sent[0].text.includes("Old news"));

  // And the scheduler sends it by itself.
  Object.assign(fake, { facts: [fact("Pro costs Rs 100")], changes: [] });
  await runDue();
  await dueAgain(id);
  fake.changes = [price("Rs 60", "Rs 100")];
  await runDue();
  for (let i = 0; i < 100 && sent.length < 2; i++) await new Promise((r) => setTimeout(r, 20));
  assert.equal(sent[1].subject, "Acme price is Rs 60");
});

test("a weekly report: once a week, only real changes, by email, and without AI when it is quiet or down", async () => {
  const { runWeekly } = await import("../src/services/reports.js");
  const { mailer } = await import("../src/services/email.js");
  const Report = await import("../src/models/report.js");
  const { weekEnd } = await import("../src/utils/when.js");
  assert.equal(weekEnd(new Date("2026-12-28T04:29:00Z")).toISOString(), "2026-12-21T04:30:00.000Z");
  assert.equal(weekEnd(new Date("2026-12-28T04:30:00Z")).toISOString(), "2026-12-28T04:30:00.000Z");
  assert.equal(weekEnd(new Date("2027-01-03T20:00:00Z")).toISOString(), "2026-12-28T04:30:00.000Z");

  const HOUR = 60 * 60 * 1000;
  const sent = [];
  let broken = false;
  mailer.send = async (mail) => { if (broken) throw new Error("down"); sent.push(mail); };
  await prisma.user.deleteMany();
  const monday = weekEnd();
  const after = (hours) => new Date(monday.getTime() + hours * HOUR);
  const ready = (id, when = after(-1)) => Promise.all([
    prisma.agent.updateMany({ where: { userId: id }, data: { nextRunAt: new Date(Date.now() + 999 * HOUR) } }),
    prisma.competitor.updateMany({ where: { userId: id }, data: { watchedAt: when } }),
    prisma.researchJob.create({ data: { userId: id, kind: "agents", status: "done", calls: 1, createdAt: when } }),
  ]);
  const alert = (userId, title, createdAt, competitor = "Acme") => prisma.alert.create({ data: { userId, title, agent: "W", tag: "Pricing", competitor, detail: "Rs 100 → Rs 80", source: "https://acme.example/pricing", createdAt } });
  const weekly = (userId) => prisma.report.findMany({ where: { userId }, orderBy: { id: "asc" } });

  const id = await watcher(["Acme", "Beta"], [{}], { emailVerifiedAt: new Date() });
  const quiet = await watcher(["Acme"], [{}], { emailVerifiedAt: new Date(), preferences: { reportEmail: false } });
  const [free, suspended, late, atWork] = [await watcher(["Acme"], [{}], { plan: "free" }), await watcher(["Acme"], [{}], { suspended: true }), await watcher(["Acme"], [{}]), await watcher(["Acme"], [{}])];
  for (const u of [id, quiet, free, suspended, atWork]) await ready(u);
  await ready(late, after(2));
  await prisma.researchJob.create({ data: { userId: atWork, kind: "agents", calls: 1 } });
  await alert(id, "Acme cut its price", after(-48));
  await alert(id, "Beta <i>raised</i> its price", after(-1), "Beta");
  await alert(id, "Long ago", after(-24 * 9));

  broken = true;
  await Promise.all([runWeekly(after(1)), runWeekly(after(1))]);
  await runWeekly(after(1.1));
  const [report, ...more] = await weekly(id);
  assert.equal(more.length, 0, "one a week");
  assert.equal(fake.requests.length, 1);
  assert.ok(!fake.requests[0].input.includes("Long ago"));
  assert.deepEqual(report.content.kpis.map((k) => k.value), ["2", "2", "1", "0"]);
  assert.deepEqual(report.content.activity.map((a) => a.events), [1, 1]);
  assert.equal(report.content.changes.length, 2, "an id that does not exist adds nothing");
  assert.equal(report.content.changes[0].source, "https://acme.example/pricing");
  assert.equal(report.content.summary, "Example summary");
  const [calm] = await weekly(quiet);
  assert.match(calm.content.summary, /1 competitor and found no changes/);
  for (const u of [free, suspended, late, atWork]) assert.equal((await weekly(u)).length, 0);
  assert.ok(!("emailedAt" in (await Report.list(id))[0]));

  assert.equal(sent.length, 0);
  broken = false;
  await runWeekly(after(2));
  await runWeekly(after(3));
  assert.deepEqual(sent.map((m) => [m.subject, m.html.includes("<i>")]), [[report.title, false]], "sent on the next try, once, and not to people who turned it off");
  assert.ok(sent[0].text.includes(`/reports/${report.id}`));

  // The next week starts where this one stopped. The AI is down: wait an hour, then six hours later go without it.
  await alert(id, "Told on Monday afternoon", after(5));
  await ready(id, after(24 * 7 - 1));
  fake.status = 403;
  fake.requests = [];
  const next = (hours) => runWeekly(after(24 * 7 + hours));
  await next(1);
  await next(1.5);
  assert.equal(fake.requests.length, 1, "not every minute");
  assert.equal((await weekly(id)).length, 1);
  await next(7);
  const second = (await weekly(id))[1];
  assert.deepEqual(second.content.changes.map((c) => c.text), ["Told on Monday afternoon"]);
  assert.match(second.content.summary, /found 1 change\./);
  assert.equal((await Report.list(id))[0].id, second.id, "newest first");
});

// ---- followers
const { checkFollowers, foundAccounts, forgetOld, readAccounts } = await import("../src/services/followers.js");
const { withKeys, platform } = await import("./fake-platforms.js");
const social = (userId, accounts) => prisma.competitor.updateMany({ where: { userId }, data: { social: accounts } });
/** As if everything so far happened `days` ago. */
async function age(userId, days) {
  const rows = await prisma.followerCount.findMany({ where: { competitor: { userId } } });
  for (const r of rows) await prisma.followerCount.update({ where: { id: r.id }, data: { readAt: new Date(r.readAt - days * 86_400_000) } });
  await dueAgain(userId);
}
const countsOf = (userId) => prisma.followerCount.findMany({ where: { competitor: { userId } }, orderBy: { id: "asc" } });

test("followers: a starting point, an alert only for a real change, and no AI", withKeys(env, async () => {
  const id = await watcher(["Acme"], [{ tracks: ["Followers"] }, { tracks: ["Followers"] }]);
  await social(id, { youtube: "@acme", instagram: "acme.in", x: "acme" });
  platform.counts = { "@acme": 10_000, "acme.in": 500, acme: 100 };
  await runDue();
  assert.equal(fake.requests.length, 0);
  assert.equal(platform.requests.length, 3, "two agents, but each account is read once");
  assert.ok(platform.requests.every((r) => !r.url.includes("secret") && JSON.stringify(r.headers).includes("secret")), "keys are never part of an address");
  assert.deepEqual((await Alert.list(id)).length, 0);
  assert.deepEqual((await agentsOf(id)).map((a) => [a.checks, a.lastError]), [[1, null], [1, null]]);

  await dueAgain(id);
  await runDue();
  assert.equal(platform.requests.length, 3, "read a moment ago");

  // 3% more, 5% more but only 25 people, and a real change.
  await age(id, 1);
  platform.counts = { "@acme": 10_300, "acme.in": 525, acme: 40 };
  await runDue();
  const [alert, ...none] = await Alert.list(id);
  assert.equal(none.length, 0);
  assert.deepEqual([alert.title, alert.detail, alert.tag, alert.source], ["Acme has fewer X followers", "100 → 40", "Followers", "https://x.com/acme"]);

  // Slow growth adds up, and is measured from the last alert.
  await age(id, 1);
  platform.counts = { "@acme": 10_600, "acme.in": 525, acme: 41 };
  await runDue();
  assert.deepEqual((await Alert.list(id)).map((a) => a.detail), ["10,000 → 10,600", "100 → 40"]);

  // Another account is not growth.
  await social(id, { youtube: "@other" });
  await age(id, 1);
  platform.counts = { "@other": 900_000 };
  await runDue();
  assert.equal((await Alert.list(id)).length, 2);
  assert.equal(await prisma.researchJob.count({ where: { userId: id, calls: { gt: 0 } } }), 0, "nothing counts towards the daily limit");
}));

test("followers: what cannot be read is explained, and the other topics still run", withKeys(env, async () => {
  const id = await watcher(["Acme", "Beta"], [{ tracks: ["Followers", "Pricing"] }]);
  await prisma.competitor.updateMany({ where: { userId: id, name: "Acme" }, data: { social: { youtube: "@gone", instagram: "gone", x: "gone" } } });
  platform.counts = {};
  await runDue();
  let [agent] = await agentsOf(id);
  assert.equal(agent.checks, 1);
  for (const text of ["social accounts of Beta", 'YouTube has no account "@gone"', 'Instagram has no account "gone"', 'X has no account "gone"']) assert.ok(agent.lastError.includes(text), text);

  const quiet = console.error;
  console.error = () => {};
  platform.status = 500;
  await dueAgain(id);
  await runDue();
  platform.status = 200;
  platform.counts = { "@gone": "hidden" };
  console.error = quiet;
  [agent] = await agentsOf(id);
  assert.match(agent.lastError, /YouTube did not answer.*X did not answer/);
  await dueAgain(id);
  await runDue();
  assert.match((await agentsOf(id))[0].lastError, /@gone hides its subscribers/);
  assert.equal((await countsOf(id)).length, 0);

  // Only followers, and nobody added an account.
  const other = await watcher(["Acme"], [{ tracks: ["Followers"] }]);
  await runDue();
  [agent] = await agentsOf(other);
  assert.deepEqual([agent.checks, /add the social accounts of Acme/.test(agent.lastError)], [0, true]);
  assert.equal(await prisma.researchJob.count({ where: { userId: other } }), 0);
}));

test("followers: numbers older than 30 days are deleted, also from YouTube's alerts", withKeys(env, async () => {
  const id = await watcher(["Acme"], [{ tracks: ["Followers"] }]);
  const company = { ...(await competitors(id))[0], social: { youtube: "@acme", x: "acme" } };
  const old = new Date(Date.now() - 31 * 86_400_000);
  platform.counts = { "@acme": 1000, acme: 1000 };
  await checkFollowers(id, [company], await agentsOf(id));
  const [first] = await countsOf(id);
  await prisma.followerCount.update({ where: { id: first.id }, data: { readAt: old } });
  const alert = (createdAt, source, detail) => ({ userId: id, agent: "A", competitor: "Acme", tag: "Followers", title: "T", createdAt, source, detail });
  await prisma.alert.createMany({ data: [alert(old, "https://www.youtube.com/@acme", "old"), alert(old, "https://x.com/acme", "x"), alert(new Date(), "https://www.youtube.com/@acme", "new")] });
  await forgetOld();
  assert.equal((await countsOf(id)).length, 1);
  assert.deepEqual((await prisma.alert.findMany({ where: { userId: id }, orderBy: { id: "asc" } })).map((a) => a.detail), ["", "x", "new"]);
}));

test("followers: account names are cleaned, and nothing else gets through", withKeys(env, async () => {
  const ok = [["youtube", "acme", "@acme"], ["youtube", "https://www.youtube.com/@Acme.In/videos", "@Acme.In"], ["youtube", "youtube.com/channel/UCabcdefghijklmnopqrstuv", "UCabcdefghijklmnopqrstuv"], ["youtube", "https://youtube.com/@%E0%A4%95%E0%A4%AE%E0%A4%B2", "@कमल"], ["instagram", "https://instagram.com/Acme.in/?hl=en", "acme.in"], ["x", "@Acme", "acme"], ["x", "twitter.com/acme/status/1", "acme"], ["x", " ", null]];
  for (const [id, text, want] of ok) assert.deepEqual(readAccounts({ [id]: text }), { [id]: want }, text);
  const bad = [["youtube", "youtube.com/c/acme"], ["youtube", "@acme&key=1"], ["youtube", "https://evil.example/@acme"], ["youtube", "https://youtube.com/%zz"], ["instagram", "acme){id}"], ["instagram", "instagram.com/p/abc"], ["x", "../../users"], ["x", "a/b"], ["x", 5], ["x", "https://x.com/"], ["x", "a_name_that_is_too_long"]];
  for (const [id, text] of bad) assert.throws(() => readAccounts({ [id]: text }), { status: 400 }, String(text));
  assert.deepEqual(foundAccounts({ youtube: "https://youtube.com/@acme", instagram: "Example instagram", x: "" }), { youtube: "@acme" });
  assert.equal(foundAccounts({ youtube: "none", instagram: "", x: "not found" })?.x, undefined);
}));

test("research suggests accounts once, and never replaces what a person saved", async () => {
  const Competitor = await import("../src/models/competitor.js");
  const id = await watcher(["Acme"], []);
  const [{ id: company }] = await competitors(id);
  await Competitor.suggestSocial(id, company, { x: "first" });
  await Competitor.suggestSocial(id, company, { x: "second" });
  assert.deepEqual((await competitors(id))[0].social, { x: "first" });
});

test("a weekly report leaves YouTube's numbers out, and keeps them from the AI", withKeys(env, async () => {
  const { withoutYouTubeNumbers } = await import("../src/services/followers.js");
  const alert = { tag: "Followers", detail: "1 → 2" };
  assert.deepEqual([["https://www.youtube.com/@a", "Followers"], ["https://x.com/a", "Followers"], ["https://www.youtube.com/@a", "News"]].map(([source, tag]) => withoutYouTubeNumbers({ ...alert, source, tag }).detail), ["", "1 → 2", "1 → 2"]);
}));
