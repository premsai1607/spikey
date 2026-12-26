import { env } from "../config/env.js";
import { withUserLock } from "../db/index.js";
import * as Agent from "../models/agent.js";
import * as Alert from "../models/alert.js";
import * as Follower from "../models/follower.js";
import { HttpError } from "../utils/http-error.js";
import { pool } from "./research.js";

/** The name of this topic, next to the ones in agents.js that are read by AI. */
export const FOLLOWERS = "Followers";
const HOUR = 60 * 60 * 1000;
/** YouTube's rules: numbers may be kept for 30 days. Used for every platform, so there is one rule. */
const KEEP = 30 * 24 * HOUR;
/** A new agent does not read again what was read this morning. X charges for every read. */
const FRESH = 12 * HOUR;
/** Smaller changes than this are normal from day to day. */
const MIN_CHANGE = 50;
const MIN_SHARE = 0.05;

async function getJson(name, url, headers) {
  const res = await fetch(url, { headers, redirect: "error", signal: AbortSignal.timeout(15_000) }).catch(() => null);
  const body = await res?.json().catch(() => null);
  return { ok: Boolean(res?.ok && body), status: res?.status, body, down: () => {
    // For the owner of the server: a key that expired or ran out also ends here. Never print the headers.
    console.error(`${name} did not give a follower count:`, res?.status ?? "no answer", body?.error?.code ?? body?.title ?? "");
    return new HttpError(503, `${name} did not answer. We will try again at the next check.`);
  } };
}
const missing = (name, handle) => new HttpError(404, `${name} has no account "${handle}" that we can read.`);

/**
 * Only official APIs: the sites forbid reading their pages with a program.
 * `clean` turns what someone typed into the account name, or null. `read` gives the number of followers.
 */
const PLATFORMS = {
  youtube: {
    name: "YouTube", unit: "subscribers", ready: () => env.youtubeKey, hosts: ["youtube.com", "m.youtube.com"], example: "@name",
    clean: (text, [first, second]) => {
      const name = first === "channel" ? second : (first ?? text);
      if (/^UC[\w-]{22}$/.test(name)) return name;
      // Old addresses such as youtube.com/c/name cannot be looked up.
      if (first && !first.startsWith("@")) return null;
      const handle = `@${name.replace(/^@/, "")}`;
      return /^@[\p{L}\p{M}\p{N}._·-]{3,30}$/u.test(handle) ? handle : null;
    },
    url: (h) => `https://www.youtube.com/${h.startsWith("@") ? `@${encodeURIComponent(h.slice(1))}` : `channel/${h}`}`,
    async read(h) {
      const query = new URLSearchParams({ part: "statistics", [h.startsWith("@") ? "forHandle" : "id"]: h });
      const { ok, body, down } = await getJson("YouTube", `https://youtube.googleapis.com/youtube/v3/channels?${query}`, { "X-Goog-Api-Key": env.youtubeKey });
      if (!ok) throw down();
      const stats = body.items?.[0]?.statistics;
      if (!stats) throw missing("YouTube", h);
      if (stats.hiddenSubscriberCount) throw new HttpError(422, `${h} hides its subscribers on YouTube.`);
      return Number(stats.subscriberCount);
    },
  },
  instagram: {
    name: "Instagram", unit: "followers", ready: () => env.instagram, hosts: ["instagram.com"], example: "name",
    clean: (text, [first]) => {
      const name = (first ?? text).replace(/^@/, "").toLowerCase();
      return /^[a-z0-9._]{1,30}$/.test(name) && !(first && ["p", "reel", "reels", "explore", "stories", "tv"].includes(name)) ? name : null;
    },
    url: (h) => `https://www.instagram.com/${h}/`,
    async read(h) {
      const query = new URLSearchParams({ fields: `business_discovery.username(${h}){followers_count}` });
      const { ok, body, down } = await getJson("Instagram", `https://graph.facebook.com/v27.0/${env.instagram.userId}?${query}`, { Authorization: `Bearer ${env.instagram.token}` });
      // Meta does not document this error. These two codes are what developers report for a private, personal or unknown account.
      if (body?.error?.code === 110 || body?.error?.error_subcode === 2207013) throw missing("Instagram", h);
      if (!ok) throw down();
      return body.business_discovery?.followers_count;
    },
  },
  x: {
    name: "X", unit: "followers", ready: () => env.xToken, hosts: ["x.com", "twitter.com", "mobile.twitter.com"], example: "name",
    clean: (text, [first]) => {
      const name = (first ?? text).replace(/^@/, "").toLowerCase();
      return /^[a-z0-9_]{1,15}$/.test(name) && !(first && ["home", "i", "search", "intent", "share", "hashtag"].includes(name)) ? name : null;
    },
    url: (h) => `https://x.com/${h}`,
    async read(h) {
      const { ok, status, body, down } = await getJson("X", `https://api.x.com/2/users/by/username/${h}?user.fields=public_metrics`, { Authorization: `Bearer ${env.xToken}` });
      if (status === 404 || (ok && !body.data)) throw missing("X", h);
      if (!ok) throw down();
      return body.data.public_metrics?.followers_count;
    },
  },
};

const ready = () => Object.entries(PLATFORMS).filter(([, p]) => p.ready());
/** Names of the platforms this server has a key for. */
export const platformNames = () => ready().map(([, p]) => p.name);

/** "https://www.youtube.com/@acme/videos" and "@acme" both become "@acme". Null when it is not an account of this platform. */
function cleanHandle(id, value) {
  const { hosts, clean } = PLATFORMS[id];
  const text = value.trim();
  if (!text.includes("/")) return clean(text, []);
  const url = URL.parse(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  if (!url || !hosts.includes(url.hostname.replace(/^www\./, ""))) return null;
  try {
    const path = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
    return path.length ? clean(text, path) : null;
  } catch {
    return null;
  }
}

/** What a person typed. An empty text removes the account. Platforms without a key are left as they are. */
export function readAccounts(body) {
  const changes = {};
  for (const [id, p] of ready()) {
    if (!(id in body)) continue;
    const value = body[id];
    if (typeof value !== "string" || value.length > 200) throw new HttpError(400, `${p.name}: enter an account name.`);
    changes[id] = value.trim() ? cleanHandle(id, value) : null;
    if (value.trim() && !changes[id]) throw new HttpError(400, `${p.name}: enter the account name, such as ${p.example}, or the address of its page.`);
  }
  return changes;
}

/** What the AI found on a website. Anything that is not an account is dropped. Undefined when nothing is left. */
export function foundAccounts(answer) {
  const found = Object.keys(PLATFORMS).flatMap((id) => (answer?.[id] ? [[id, cleanHandle(id, answer[id])]] : [])).filter(([, handle]) => handle);
  return found.length ? Object.fromEntries(found) : undefined;
}

export const hasAccounts = (company) => ready().some(([id]) => company.social?.[id]);

/** For the competitor's page: each platform with its account, the latest number and the first one of the last 30 days. */
export async function accountsOf({ id: competitorId, social }) {
  const rows = await Follower.since(competitorId, new Date(Date.now() - KEEP));
  return ready().map(([id, p]) => {
    const handle = social?.[id] ?? "";
    const mine = rows.filter((r) => r.platform === id && r.handle === handle);
    const point = (row) => row && { count: row.count, readAt: row.readAt };
    return { id, name: p.name, unit: p.unit, example: p.example, handle, url: handle && p.url(handle), latest: point(mine.at(-1)) ?? null, first: mine.length > 1 ? point(mine[0]) : null };
  });
}

/** Reads every account of these competitors once. Returns, per competitor, how many were read and what went wrong. */
export async function checkFollowers(userId, companies, agents) {
  const jobs = companies.flatMap((company) => ready().filter(([id]) => company.social?.[id]).map(([id]) => ({ company, id, handle: company.social[id] })));
  const results = await pool(jobs, (job) => checkAccount(userId, job, agents));
  const byCompany = new Map(companies.map((c) => [c.id, { read: 0, problems: [] }]));
  results.forEach(({ reason }, i) => {
    const entry = byCompany.get(jobs[i].company.id);
    if (!reason) return void entry.read++;
    if (!(reason instanceof HttpError)) console.error(reason);
    entry.problems.push(reason instanceof HttpError ? reason.message : `Could not check ${jobs[i].company.name} on ${PLATFORMS[jobs[i].id].name}.`);
  });
  return byCompany;
}

const number = new Intl.NumberFormat("en-IN");

async function checkAccount(userId, { company, id, handle }, agents) {
  const platform = PLATFORMS[id];
  const now = new Date();
  const earlier = (await Follower.since(company.id, new Date(now - KEEP))).filter((r) => r.platform === id);
  // Whatever the account was called: someone who keeps changing it cannot make us pay X for every try.
  if (earlier.at(-1)?.readAt > now - FRESH) return;
  const count = await platform.read(handle);
  if (!Number.isInteger(count) || count < 0 || count > 2_000_000_000) throw new HttpError(503, `${platform.name} did not give a number for ${handle}.`);

  // Compared with the last number we alerted about, so that slow growth is also noticed, but never with another account.
  const same = earlier.filter((r) => r.handle === handle);
  const before = same.findLast((r) => r.alerted) ?? same[0];
  const change = before ? Math.abs(count - before.count) : 0;
  const isNews = change >= MIN_CHANGE && change >= before.count * MIN_SHARE;
  await withUserLock(userId, async (tx) => {
    const live = await Agent.listAll(userId, tx);
    const agent = isNews && agents.find((a) => a.tracks.includes(FOLLOWERS) && a.competitors.includes(company.name) && live.some((l) => l.id === a.id));
    await Follower.create({ competitorId: company.id, platform: id, handle, count, alerted: Boolean(agent), readAt: now }, tx);
    if (agent) await Alert.createMany([{
      userId, agentId: agent.id, agent: agent.name, competitor: company.name, tag: FOLLOWERS, source: platform.url(handle), createdAt: now,
      title: `${company.name} has ${count > before.count ? "more" : "fewer"} ${platform.name} ${platform.unit}`,
      detail: `${number.format(before.count)} → ${number.format(count)}`,
    }], tx);
  });
}

/** YouTube's numbers may not be kept in reports or given to an AI, so those get the alert without them. */
export const withoutYouTubeNumbers = (alert) => (alert.tag === FOLLOWERS && alert.source?.startsWith(Follower.YOUTUBE) ? { ...alert, detail: "" } : alert);

/** Deletes numbers older than 30 days. The server calls this at the start and every hour. */
export const forgetOld = (now = new Date()) => Follower.forget(FOLLOWERS, new Date(now - KEEP));
