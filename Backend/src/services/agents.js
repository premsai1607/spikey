import { env } from "../config/env.js";
import { withUserLock } from "../db/index.js";
import * as Agent from "../models/agent.js";
import * as Alert from "../models/alert.js";
import * as Competitor from "../models/competitor.js";
import * as Job from "../models/research-job.js";
import { findById } from "../models/user.js";
import { HttpError } from "../utils/http-error.js";
import { nextRun } from "../utils/when.js";
import { generate, list, obj, oneOf, str } from "./ai.js";
import { emailAlerts, inBackground } from "./email.js";
import { checkFollowers, FOLLOWERS, hasAccounts, platformNames } from "./followers.js";
import { limitsFor } from "./pricing.js";
import { pool } from "./research.js";

/**
 * What an agent can track on a website, read by AI (followers.js has the one other topic): where to look, what counts, and the label of its alerts.
 * `compare` topics always have something on the page, so without an earlier reading nothing can be called a change.
 */
export const TOPICS = {
  Pricing: { tag: "Pricing", pages: ["/pricing"], compare: true, look: "Plans, prices, limits, discounts" },
  Launches: { tag: "Product", pages: ["/blog", "/changelog"], look: "New products, features and releases" },
  Funding: { tag: "Funding", pages: ["/news", "/press"], look: "Funding rounds, investors, acquisitions" },
  Hiring: { tag: "Growth", pages: ["/careers", "/jobs"], look: "Number and kind of open roles, new offices, team size" },
  Website: { tag: "Website", pages: ["/about"], compare: true, look: "Main headline, offer and target customer. Ignore small wording changes" },
  Ads: { tag: "Promotion", pages: [], look: "Offers, campaigns and promotions shown on the website" },
  News: { tag: "News", pages: ["/news", "/blog"], look: "Announcements, partnerships, events" },
};

const USERS_AT_ONCE = 3;
const RETRY = 60 * 60 * 1000;
const busy = new Set();

/** Starts every agent that is due. The server calls this once a minute. */
// shortcut: runs inside this server process. The claim in the database keeps a second server from repeating a run,
// but a restart loses the runs in progress until their next turn. Move to a job queue when that matters.
export async function runDue() {
  if (!env.geminiKey) return;
  const due = await Agent.dueUsers([...busy], USERS_AT_ONCE - busy.size);
  await Promise.all(due.filter((id) => !busy.has(id)).map((id) => {
    busy.add(id);
    return runUser(id).catch(console.error).finally(() => busy.delete(id));
  }));
}

const topicsOf = (agents, company) => [...new Set(agents.filter((a) => a.competitors.includes(company.name)).flatMap((a) => a.tracks))].filter((t) => TOPICS[t]);

const tracksFollowers = (agent, company) => agent.tracks.includes(FOLLOWERS) && agent.competitors.includes(company.name);

/** What to tell the owner of an agent about the follower counts of `companies`. */
function followerProblems(companies, followers) {
  if (!companies.length) return [];
  if (!platformNames().length) return ["Follower counts are not set up on this server."];
  const without = companies.filter((c) => !hasAccounts(c)).map((c) => c.name);
  return [
    without.length && `To count followers, add the social accounts of ${without.join(", ")} on the competitor's page.`,
    ...companies.flatMap((c) => followers.get(c.id)?.problems ?? []),
  ];
}

/** Takes the user's due agents, sets their next turn, and decides what this run may read. Null when there is nothing to do. */
const claim = (userId) =>
  withUserLock(userId, async (tx) => {
    if (await Job.isRunning(userId, ["agents"], tx)) return null;
    const now = new Date();
    const user = await findById(userId, tx);
    const all = await Agent.listAll(userId, tx);
    const due = all.filter((a) => a.active && a.nextRunAt <= now);
    if (!due.length) return null;
    for (const a of due) await Agent.set([a.id], { nextRunAt: nextRun(a.frequency, now) }, tx);

    const limits = await limitsFor(user, tx);
    const inPlan = new Set(all.slice(0, limits.agents).map((a) => a.id));
    const agents = due.filter((a) => inPlan.has(a.id));
    await Agent.set(due.filter((a) => !inPlan.has(a.id)).map((a) => a.id), { lastError: `Not running: your plan includes ${limits.agents} agents.` }, tx);
    if (!agents.length) return null;

    // Each competitor is read once, however many agents watch it. When the daily limit is short, the ones that waited longest go first.
    const rivals = await Competitor.toWatch(userId, tx);
    const watched = rivals.filter((c) => topicsOf(agents, c).length);
    const left = Math.max(0, limits.dailyCalls - (await Job.callsToday(userId, tx)));
    const companies = watched.slice(0, left);
    // These come from the platforms, not from AI, so they do not count towards the daily limit.
    const followed = rivals.filter((c) => hasAccounts(c) && agents.some((a) => tracksFollowers(a, c)));
    const job = companies.length || followed.length ? await Job.create(userId, { kind: "agents", calls: companies.length }, tx) : null;
    return { agents, rivals, watched, companies, followed, job };
  });

async function runUser(userId) {
  const run = await claim(userId);
  if (!run) return;
  const { agents, rivals, watched, companies, followed, job } = run;
  let used = 0;
  try {
    const ask = async (request) => {
      const reply = await generate(request);
      used++;
      return reply;
    };
    const [results, followers] = await Promise.all([pool(companies, (company) => check(userId, company, agents, ask)), checkFollowers(userId, followed, agents)]);
    const reasons = results.flatMap((r) => r.reason ?? []);
    for (const reason of reasons) if (!(reason instanceof HttpError)) console.error(reason);
    const down = reasons.length > 0 && reasons.length === results.length && reasons.every((r) => r.status === 503);

    for (const agent of agents) {
      const mine = (c) => agent.competitors.includes(c.name);
      const failed = companies.filter((c, i) => mine(c) && results[i].reason).map((c) => c.name);
      const skipped = watched.filter((c) => mine(c) && !companies.includes(c)).length;
      const read = companies.filter(mine).length - failed.length;
      const usesAi = watched.some(mine);
      const social = rivals.filter((c) => tracksFollowers(agent, c));
      const problem = !usesAi && !social.length ? "There is nothing to check. Edit the agent and pick a competitor and a topic."
        : down && usesAi ? "The AI service did not answer. We will try again in an hour."
        : skipped ? `Today's AI limit was reached before ${skipped} of its competitors were checked.`
        : failed.length ? `Could not check ${failed.join(", ")}.` : null;
      const lastError = [problem, ...followerProblems(social, followers)].filter(Boolean).join(" ") || null;
      const counted = social.some((c) => followers.get(c.id)?.read);
      await Agent.set([agent.id], { lastError, ...((read > 0 || counted) && { lastRunAt: new Date(), checks: { increment: 1 } }), ...(down && usesAi && { nextRunAt: new Date(Date.now() + RETRY) }) });
    }
    const worked = results.some((r) => !r.reason) || [...followers.values()].some((f) => f.read);
    const error = reasons[0] ? (reasons[0] instanceof HttpError ? reasons[0].message : "Something went wrong.") : ([...followers.values()].flatMap((f) => f.problems)[0] ?? null);
    if (job) await Job.update(job.id, { status: worked ? "done" : "failed", progress: 100, error });
    inBackground(() => emailAlerts(userId));
  } catch (err) {
    if (job) await Job.update(job.id, { status: "failed", error: "Something went wrong." });
    throw err;
  } finally {
    if (job) await Job.update(job.id, { calls: used, finishedAt: new Date() });
  }
}

const plain = (text) => text.toLowerCase().replace(/\s+/g, " ").trim();
const plainUrl = (url) => url.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Reads one competitor, saves what it says now, and turns real differences into alerts. */
async function check(userId, company, agents, ask) {
  const topics = topicsOf(agents, company);
  const before = company.watch ?? { topics: [], facts: [] };
  const { answer, read } = await ask({
    task: `Check ${JSON.stringify(company.name)} (${company.site}) for changes on the topics in DATA.
In "facts", write down what the pages say now, one short fact each, with exact names, numbers and dates.
In "changes", list only real differences from previousFacts, or news dated after lastChecked. Leave it empty when nothing changed: that is normal.
Different wording of the same fact is not a change. A fact that is missing today is not a change, because its page may not have opened. Leave out everything in alreadyReported.`,
    data: {
      topics: Object.fromEntries(topics.map((t) => [t, TOPICS[t].look])),
      lastChecked: company.watchedAt,
      previousFacts: before.facts,
      alreadyReported: await Alert.recentTitles(userId, company.name),
    },
    pages: [...new Set(["", ...topics.flatMap((t) => TOPICS[t].pages)])].map((path) => `https://${company.site}${path}`),
    schema: obj({
      facts: list(obj({ topic: oneOf(...topics), fact: str("For example: Pro plan costs Rs 2,999 a month") }), 40),
      changes: list(obj({
        topic: oneOf(...topics),
        title: str("What happened, with the company's name, under 12 words"),
        was: str("The earlier value, or empty when it is new"),
        now: str("The new value"),
        page: str("Address of the page that shows it"),
      }), 6),
    }),
  });
  if (!read.length) throw new HttpError(422, `We could not open ${company.site}.`);

  // The first look at a topic is only a starting point: everything would seem new.
  const known = (topic) => before.topics.includes(topic) && (!TOPICS[topic].compare || before.facts.some((f) => f.topic === topic));
  const changes = answer.changes.filter((c) => known(c.topic) && c.title && c.now && plain(c.was) !== plain(c.now));
  const facts = answer.facts.filter((f) => f.fact);
  // Keep the earlier facts of a topic whose page did not open this time, or that no due agent asked about.
  const kept = before.facts.filter((f) => !facts.some((g) => g.topic === f.topic));

  await withUserLock(userId, async (tx) => {
    const now = new Date();
    const live = await Agent.listAll(userId, tx);
    const alerts = changes.flatMap(({ topic, title, was, now: is, page }) => {
      // shortcut: when several agents watch the same thing, the first one gets the alert, so nobody is told twice.
      const agent = agents.find((a) => a.tracks.includes(topic) && a.competitors.includes(company.name) && live.some((l) => l.id === a.id));
      if (!agent) return [];
      const detail = (was ? `${was} → ${is}` : is).slice(0, 400);
      return { userId, agentId: agent.id, agent: agent.name, competitor: company.name, tag: TOPICS[topic].tag, title: title.slice(0, 160), detail, source: read.find((url) => plainUrl(url) === plainUrl(page)) ?? read[0], createdAt: now };
    });
    const { count } = await Competitor.update(userId, company.id, { watchedAt: now, watch: { topics: [...new Set([...before.topics, ...topics])], facts: [...kept, ...facts] } }, tx);
    if (count && alerts.length) await Alert.createMany(alerts, tx);
  });
}
