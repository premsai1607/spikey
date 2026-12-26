import { env } from "../config/env.js";
import { prisma } from "../db/index.js";
import * as Alert from "../models/alert.js";
import * as Report from "../models/report.js";
import * as Job from "../models/research-job.js";
import { findById, preferencesOf } from "../models/user.js";
import * as Workspace from "../models/workspace.js";
import { HttpError } from "../utils/http-error.js";
import { dayMonth, weekEnd } from "../utils/when.js";
import { generate, int, list, obj, str } from "./ai.js";
import { sendReport } from "./email.js";
import { withoutYouTubeNumbers } from "./followers.js";

const HOUR = 60 * 60 * 1000;
const WEEK = 7 * 24 * HOUR;
const USERS_AT_ONCE = 3;
/** How long a report waits for the AI. After that it goes out with the facts only. */
const PATIENCE = 6 * HOUR;
const busy = new Set();
const waiting = new Map();
let lastPost = 0;

const schema = obj({
  summary: str("What happened this week and what it means for the customer, in 2 to 4 sentences"),
  important: list(int(0, 1000, "`id` from `changes`"), 10, "The changes that matter most to the customer, most important first"),
  actions: list(str("One thing to do next week and why, under 25 words"), 4),
});

/** Writes the reports that are due. The server calls this once a minute, and each user gets one a week. */
// shortcut: runs inside this server process, like the agents. Move both to a job queue before running more than one server.
export async function runWeekly(now = new Date()) {
  if (!env.geminiKey) return;
  const end = weekEnd(now);
  const skip = [...busy, ...[...waiting].filter(([, until]) => until > now).map(([id]) => id)];
  const due = await Report.dueUsers(end, new Date(end - WEEK), skip, USERS_AT_ONCE - busy.size);
  await Promise.all(due.filter((id) => !busy.has(id)).map((id) => {
    busy.add(id);
    return write(id, end, now).catch(console.error).finally(() => busy.delete(id));
  }));
  // An email that failed is tried again twice an hour, for a day and a half.
  if (now - lastPost < HOUR / 2) return;
  lastPost = now;
  for (const { id } of await Report.notEmailed(now)) await emailReport(id).catch((err) => console.error("A report was not emailed:", err.message));
}

const plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

async function write(userId, end, now) {
  const [user, { profile, answers }, insights, previous] = await Promise.all([findById(userId), Workspace.find(userId), Report.openInsights(userId), Report.latestWeekly(userId)]);
  // From where the last report stopped, so that no change is left out or told twice.
  const from = previous && previous.createdAt > new Date(end - 2 * WEEK) ? previous.createdAt : new Date(end - WEEK);
  const [found, checks, checked] = await Promise.all([Alert.between(userId, from, now), Report.checksBetween(userId, from, now), Report.competitorsChecked(userId, from)]);
  const alerts = found.map(withoutYouTubeNumbers);

  const facts = `Your agents checked ${plural(checked, "competitor")} and found ${alerts.length ? plural(alerts.length, "change") : "no changes"}.`;
  let answer = { summary: alerts.length ? facts : `${facts} There is nothing you need to react to this week.`, important: [], actions: insights.slice(0, 3).map((i) => i.title) };
  // A quiet week needs no AI.
  if (alerts.length) {
    const job = await Job.create(userId, { kind: "report", calls: 1 }, prisma);
    try {
      answer = (await generate({
        task: "Write the customer's weekly competitor report. `changes` is everything that happened. Do not mention any other event. Tie each action to one of the changes and to the customer's own goals.",
        data: {
          customer: { company: user.company, profile, answers },
          changes: alerts.map(({ competitor, tag, title, detail }, id) => ({ id, competitor, topic: tag, title, detail })),
          earlierRecommendations: insights.map((i) => i.title),
        },
        schema,
      })).answer;
      await Job.update(job.id, { status: "done", progress: 100, finishedAt: new Date() });
    } catch (err) {
      await Job.update(job.id, { status: "failed", calls: 0, error: err instanceof HttpError ? err.message : "Something went wrong.", finishedAt: new Date() });
      if (!(err instanceof HttpError)) console.error(err);
      if (now - end < PATIENCE) return void waiting.set(userId, new Date(now.getTime() + HOUR));
    }
  }
  waiting.delete(userId);

  const first = [...new Set(answer.important)].flatMap((id) => alerts[id] ?? []);
  const changes = [...first, ...alerts.filter((a) => !first.includes(a))].slice(0, 10);
  const events = Object.entries(Object.groupBy(alerts, (a) => a.competitor)).map(([name, { length }]) => ({ name, events: length })).sort((a, b) => b.events - a.events);
  const report = await Report.create({
    userId, type: "Weekly", weekEnd: end, createdAt: now, date: dayMonth(now),
    title: `Weekly report: ${dayMonth(from)} to ${dayMonth(now)}`,
    meta: `${plural(checked, "competitor")}  ·  ${plural(alerts.length, "change")}`,
    content: {
      kpis: [["Changes found", alerts.length], ["Competitors checked", checked], ["Agent runs", checks], ["Open insights", insights.length]].map(([label, value]) => ({ label, value: String(value) })),
      summary: answer.summary || facts,
      activity: events.slice(0, 10),
      changes: changes.map((a) => ({ tag: a.tag, text: a.title, detail: a.detail, source: a.source })),
      actions: answer.actions.filter(Boolean),
    },
  });
  // Someone else's server was faster, or the account is gone.
  if (report) await emailReport(report.id).catch((err) => console.error("A report was not emailed:", err.message));
}

async function emailReport(id) {
  const report = await prisma.report.findUnique({ where: { id }, include: { user: true } });
  if (!report || report.emailedAt || !report.user.emailVerifiedAt || report.user.suspended || !preferencesOf(report.user).reportEmail) return;
  await sendReport(report.user, report);
  await prisma.report.update({ where: { id }, data: { emailedAt: new Date() } });
}
