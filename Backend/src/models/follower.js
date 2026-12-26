import { prisma } from "../db/index.js";

export const YOUTUBE = "https://www.youtube.com/";

/** Oldest first. */
export const since = (competitorId, from) => prisma.followerCount.findMany({ where: { competitorId, readAt: { gte: from } }, orderBy: { readAt: "asc" } });
export const create = (data, tx) => tx.followerCount.create({ data });
export const forget = (tag, before) => prisma.$transaction([
  prisma.followerCount.deleteMany({ where: { readAt: { lt: before } } }),
  prisma.alert.updateMany({ where: { tag, source: { startsWith: YOUTUBE }, createdAt: { lt: before }, detail: { not: "" } }, data: { detail: "" } }),
]);
