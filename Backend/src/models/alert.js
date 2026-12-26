import { prisma } from "../db/index.js";
import { ago, dayGroup } from "../utils/when.js";
import * as Competitor from "./competitor.js";

/** Newest first. `slug` links to the competitor, and is null when it is no longer tracked. */
export async function list(userId) {
  const [alerts, competitors] = await Promise.all([
    prisma.alert.findMany({ where: { userId }, omit: { userId: true, agentId: true, emailedAt: true }, orderBy: [{ createdAt: { sort: "desc", nulls: "last" } }, { id: "asc" }], take: 200 }),
    Competitor.list(userId),
  ]);
  return alerts.map(({ createdAt, ...a }) => ({ ...a, ...(createdAt && { day: dayGroup(createdAt), time: ago(createdAt) }), slug: competitors.find((c) => c.name === a.competitor)?.slug ?? null }));
}

export const markAllRead = (userId) => prisma.alert.updateMany({ where: { userId }, data: { isRead: true } });
export const createMany = (data, tx) => tx.alert.createMany({ data });
/** From the last day and a half, so that nobody gets a pile of old news after turning emails on. */
export const notEmailed = (userId) => prisma.alert.findMany({ where: { userId, emailedAt: null, createdAt: { gt: new Date(Date.now() - 36 * 60 * 60 * 1000) } }, orderBy: { id: "asc" }, take: 50 });
export const markEmailed = (ids) => prisma.alert.updateMany({ where: { id: { in: ids } }, data: { emailedAt: new Date() } });
/** For the AI, which does not look at followers. */
export const recentTitles = async (userId, competitor) => (await prisma.alert.findMany({ where: { userId, competitor, tag: { not: "Followers" } }, select: { title: true, detail: true }, orderBy: { id: "desc" }, take: 15 })).map((a) => [a.title, a.detail].filter(Boolean).join(": "));
/** Oldest first. */
export const between = (userId, from, to) => prisma.alert.findMany({ where: { userId, createdAt: { gte: from, lt: to } }, orderBy: { id: "asc" }, take: 200 });
