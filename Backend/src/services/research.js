import { withUserLock } from "../db/index.js";
import * as Competitor from "../models/competitor.js";
import * as Insight from "../models/insight.js";
import * as Job from "../models/research-job.js";
import { findById, update as updateUser } from "../models/user.js";
import * as Workspace from "../models/workspace.js";
import { env } from "../config/env.js";
import { found, HttpError } from "../utils/http-error.js";
import { slugOf } from "../utils/slug.js";
import * as validate from "../utils/validate.js";
import { bool, generate, int, list, obj, oneOf, str } from "./ai.js";
import { foundAccounts } from "./followers.js";
import { fullRunCalls, limitsFor, RUN_MAX } from "./pricing.js";

/** Some suggestions turn out to be wrong or closed, so ask for a few more than there is room for. */
const SPARE = 2;
const AT_ONCE = 4;

const profileSchema = obj({
  companyName: str("The company's name"),
  tagline: str("What it is, in 3 to 6 words"),
  description: str("What it does and for whom, in 1 or 2 sentences"),
  industry: str("For example: Logistics SaaS"),
  founded: str("Year"),
  teamSize: str("For example: 25 to 50"),
  headquarters: str("City, country"),
  products: list(obj({ name: str("Product or service"), note: str("What it does, in under 8 words"), price: str("Price with currency, as shown on the page") }), 6),
  idealCustomer: str("One sentence"),
  regions: list(str("Country or region it sells to"), 6),
  segments: list(str("Customer segment, 1 to 4 words"), 6),
  positioning: list(str("What makes it different, under 10 words"), 4),
  keywords: list(str("Search phrase its buyers use"), 8),
});

const discoverSchema = obj({
  competitors: list(obj({ name: str("Company name"), site: str("Its own website domain, for example company.com"), type: oneOf("Direct", "Indirect", "International") }), RUN_MAX + SPARE),
});

const competitorSchema = obj({
  isCompetitor: bool("True only if the pages really belong to this company, it is still in business, and it competes with the customer"),
  type: oneOf("Direct", "Indirect", "International"),
  summary: str("What it offers and to whom, in one sentence"),
  price: str("Lowest price, for example Rs 6,500/mo, or 'Custom' if the page says to contact sales"),
  team: str("Team size, for example 200+"),
  funding: str("Total funding, for example $40M"),
  overlap: int(0, 100, "Your estimate of how much of the customer's market it also targets"),
  threat: oneOf("High threat", "Medium threat", "Low threat"),
  aiSummary: str("How it competes with the customer and where it is weak, in 2 or 3 sentences"),
  strengths: list(str("Under 12 words"), 4),
  weaknesses: list(str("Under 12 words"), 4),
  plans: list(obj({ name: str("Plan name"), note: str("Main limit or feature"), price: str("Price as shown on the page") }), 5),
  recommendation: obj({ title: str("What the customer should do about this rival, under 8 words"), text: str("How, in 1 or 2 sentences") }),
  social: obj({
    youtube: str("Address of the company's own YouTube channel, only if its pages link to it"),
    instagram: str("The same for Instagram"),
    x: str("The same for X or Twitter"),
  }),
  activity: list(obj({ text: str("News or change announced on the pages"), when: str("Its date as shown on the page"), kind: oneOf("Pricing", "Product", "Hiring", "Funding", "Other") }), 4),
});

const strategySchema = obj({
  rows: list(obj({ label: str("What is compared, 1 to 4 words"), cells: list(str("One value per company, in the order of `companies`. 'Yes' or 'No' for features. 'Not found' when unknown."), 4) }), 8),
  win: list(str("Where the customer is ahead, with the reason"), 3),
  trail: list(str("Where the customer is behind, with the reason"), 3),
  marketPosition: int(0, 100, "Your estimate of how strong the customer's position is against these rivals"),
  insights: list(
    obj({
      type: oneOf("Threat", "Opportunity", "Quick win"),
      title: str("An action to take, under 9 words"),
      text: str("Why and how, in 2 sentences, specific to this customer"),
      evidence: list(str("The fact behind it, 2 to 4 words"), 3),
      sources: list(int(0, 1000, "`id` from `sources`"), 4, "Only the sources that support this insight"),
      impact: oneOf("High", "Medium", "Low"),
      effort: oneOf("High", "Medium", "Low"),
    }),
    6,
  ),
});

const pagesOf = (site) => ["", "/about", "/pricing"].map((path) => `https://${site}${path}`);
const hostOf = (site) => site.toLowerCase().split("/")[0].replace(/^www\./, "");
const unknown = (text) => text || null;

/** Runs `work` on every item, a few at a time. Returns like Promise.allSettled. */
export async function pool(items, work) {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await work(items[i]).then((value) => ({ value }), (reason) => ({ reason }));
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  return results;
}

async function buildProfile(user, answers, ask) {
  const { answer, read } = await ask({
    task: "Write a business profile of the customer. Their own answers win over the website. Leave out what neither one says.",
    data: { website: user.website, company: user.company, answers },
    pages: user.website ? pagesOf(user.website) : [],
    schema: profileSchema,
  });
  const { companyName, industry, founded, teamSize, headquarters, ...rest } = answer;
  const facts = Object.fromEntries(Object.entries({ Industry: industry, Founded: founded, "Team size": teamSize, Headquarters: headquarters }).filter(([, value]) => value));
  const { profile: old } = await Workspace.find(user.id);
  const profile = { ...old, ...rest, facts, sources: read };
  await Workspace.update(user.id, { profile });
  if (!user.company && companyName) await updateUser(user.id, { company: companyName.slice(0, 200) });
  return profile;
}

/** Companies that are not tracked yet, best match first. */
async function discover({ user, answers, profile, tracked, slots }, ask) {
  const { answer } = await ask({
    task: `List ${slots + SPARE} real companies that compete with the customer, strongest first. Put the ones in knownCompetitors first. Mix direct rivals in the customer's own country, indirect alternatives, and international rivals in the countries it sells to. Give each one's real website domain. Leave out any company you are not sure exists, the customer itself, and everything in alreadyTracked.`,
    data: { profile, answers, website: user.website, alreadyTracked: tracked.map((c) => c.name) },
    schema: discoverSchema,
    deep: true,
  });
  const taken = new Set([...tracked.flatMap((c) => [c.slug, hostOf(c.site)]), hostOf(user.website)]);
  return answer.competitors.flatMap(({ name: longName, site: address, type }) => {
    const name = longName.slice(0, 80).trim();
    const slug = slugOf(name);
    let site;
    try {
      site = validate.site(address, "Website");
    } catch {
      return [];
    }
    if (!slug || taken.has(slug) || taken.has(hostOf(site))) return [];
    taken.add(slug).add(hostOf(site));
    return { name, slug, site, type };
  });
}

/** Reads a competitor's website. Returns null when none of its pages could be opened. */
async function study({ name, site }, { profile, answers }, ask) {
  const { answer, read } = await ask({
    task: `Research ${JSON.stringify(name)} (${site}) as a competitor of the customer described in DATA. "International" means it is based outside the customer's main country.`,
    data: { customer: profile, answers },
    pages: pagesOf(site),
    schema: competitorSchema,
  });
  if (!read.length) return null;
  const { isCompetitor, type, summary, price, team, funding, overlap, threat, social, ...detail } = answer;
  return { isCompetitor, social: foundAccounts(social), research: { type, summary, price: unknown(price), team: unknown(team), funding: unknown(funding), overlap, threat, detail, sources: read, researchedAt: new Date() } };
}

async function buildStrategy(userId, ask) {
  const [user, { profile, answers }, all] = await Promise.all([findById(userId), Workspace.find(userId), Competitor.withDetail(userId)]);
  const rivals = all.filter((c) => c.overlap !== null).sort((a, b) => b.overlap - a.overlap).slice(0, RUN_MAX);
  if (!rivals.length) throw new HttpError(409, "Your profile is ready, but we could not confirm any competitors. Add one yourself from the Competitors page.");

  const compared = [...rivals.filter((c) => c.type === "Direct"), ...rivals.filter((c) => c.type !== "Direct")].slice(0, 3);
  const names = [`${user.company || "Your business"} (You)`, ...compared.map((c) => c.name)];
  const sources = [...(profile.sources ?? []).map((url) => ({ url, about: "the customer" })), ...rivals.flatMap((c) => c.sources.map((url) => ({ url, about: c.name })))];
  const { answer } = await ask({
    task: "Compare the customer with its rivals, then recommend 4 to 6 actions for the customer's own goals and challenges. Include at least one quick win. Every insight must rest on facts in DATA.",
    data: {
      customer: profile, answers, companies: names,
      rivals: rivals.map(({ name, type, summary, price, team, funding, overlap, threat, detail }) => ({ name, type, summary, price, team, funding, overlap, threat, ...detail })),
      sources: sources.map((s, id) => ({ id, ...s })),
    },
    schema: strategySchema,
    deep: true,
  });
  const cell = (text) => ({ yes: true, no: false })[text.toLowerCase()] ?? (text || "Not found");
  const comparison = { names, rows: answer.rows.filter((r) => r.cells.length === names.length).map((r) => ({ label: r.label, cells: r.cells.map(cell) })), win: answer.win, trail: answer.trail };
  const insights = answer.insights.map((i) => ({ ...i, sources: [...new Set(i.sources.flatMap((id) => sources[id]?.url ?? []))] }));
  await withUserLock(userId, async (tx) => {
    const { profile: current } = await Workspace.find(userId, tx);
    await Workspace.update(userId, { comparison, profile: { ...current, marketPosition: answer.marketPosition } }, tx);
    await Insight.replaceOpen(userId, insights, tx);
  });
}

async function runFull(user, ask, progress) {
  const { answers } = await Workspace.find(user.id);
  const profile = await buildProfile(user, answers, ask);

  await progress(1, 15);
  const tracked = await Competitor.list(user.id);
  const refresh = tracked.toSorted((a, b) => (a.researchedAt ?? 0) - (b.researchedAt ?? 0)).slice(0, RUN_MAX);
  const slots = Math.min((await limitsFor(user)).competitors - tracked.length, RUN_MAX - refresh.length);
  const fresh = slots > 0 ? await discover({ user, answers, profile, tracked, slots }, ask) : [];

  await progress(2, 30);
  const work = [...refresh, ...fresh];
  let done = 0;
  const results = await pool(work, async (company) => {
    try {
      const result = await study(company, { profile, answers }, ask);
      if (!result) return;
      if (company.id) await saveStudy(user.id, company.id, result);
      else if (result.isCompetitor) await addIfRoom(user.id, { name: company.name, slug: company.slug, site: company.site, social: result.social, ...result.research });
    } finally {
      await progress(2, 30 + Math.round((++done / work.length) * 50));
    }
  });
  // One site that fails is normal. When all of them do, something is wrong with the service.
  if (results.length && results.every((r) => r.reason)) throw results[0].reason;
  for (const { reason } of results) if (reason) console.error("A competitor was skipped:", reason.message);

  await progress(3, 85);
  await buildStrategy(user.id, ask);
}

async function saveStudy(userId, id, { research, social }) {
  await Competitor.update(userId, id, research);
  if (social) await Competitor.suggestSocial(userId, id, social);
}

const addIfRoom = (userId, competitor) =>
  withUserLock(userId, async (tx) => {
    const user = await findById(userId, tx);
    const names = await Competitor.slugs(userId, tx);
    if (names.length < (await limitsFor(user, tx)).competitors && !names.includes(competitor.slug)) await Competitor.create(userId, competitor, tx);
  });

async function runCompetitor(user, slug, ask) {
  const [company, { profile, answers }] = await Promise.all([Competitor.find(user.id, slug), Workspace.find(user.id)]);
  const result = await study(company, { profile, answers }, ask);
  if (!result) throw new HttpError(422, `We could not open ${company.site}. Check the address, or add the competitor again with the right one.`);
  await saveStudy(user.id, company.id, result);
}

/** Starts research in the background and returns its job at once. */
// shortcut: runs inside this server process. Move to a job queue before running more than one server.
export async function start(userId, { kind, slug }) {
  if (!env.geminiKey) throw new HttpError(503, "AI research is not set up yet. Add GEMINI_API_KEY to Backend/.env and restart the server.");
  const user = await findById(userId);
  const limits = await limitsFor(user);
  const { answers } = await Workspace.find(userId);
  if (kind === "competitor") found(await Competitor.find(userId, slug), "Competitor");
  else if (!user.website && !answers.sells) throw new HttpError(400, "Add your website, or tell us what you sell, before starting the research.");

  const calls = { full: fullRunCalls(limits.competitors), insights: 1, competitor: 1 }[kind];
  const job = await withUserLock(userId, async (tx) => {
    if (kind !== "competitor" && (await Job.isRunning(userId, ["full", "insights"], tx))) throw new HttpError(409, "Your research is already running.");
    if ((await Job.callsToday(userId, tx)) + calls > limits.dailyCalls) throw new HttpError(429, "You have reached today's research limit. Please try again tomorrow.");
    return Job.create(userId, { kind, calls }, tx);
  });

  let used = 0;
  const ask = async (request) => {
    const reply = await generate(request);
    used++;
    return reply;
  };
  const progress = (step, percent) => Job.update(job.id, { step, progress: percent });
  const work = { full: () => runFull(user, ask, progress), insights: () => buildStrategy(userId, ask), competitor: () => runCompetitor(user, slug, ask) }[kind];
  const finish = (result) => Job.update(job.id, { ...result, calls: used, finishedAt: new Date() });
  work()
    .then(() => finish({ status: "done", progress: 100 }))
    .catch((err) => {
      if (!(err instanceof HttpError)) console.error(err);
      return finish({ status: "failed", error: err instanceof HttpError ? err.message : "Something went wrong during the research. Please try again." });
    })
    .catch(console.error);
  return job;
}
