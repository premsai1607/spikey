import { prisma } from "../db/index.js";

const internal = { weekEnd: true, createdAt: true, emailedAt: true };

export const list = (userId) => prisma.report.findMany({ where: { userId }, omit: { userId: true, content: true, ...internal }, orderBy: [{ createdAt: { sort: "desc", nulls: "last" } }, { id: "asc" }], take: 200 });
export const find = (userId, id) => prisma.report.findUnique({ where: { id, userId }, omit: { userId: true, ...internal } });
export const markRead = async (userId, id) => (await prisma.report.updateMany({ where: { id, userId }, data: { isRead: true } })).count > 0;

// For the scheduler.
const checksIn = (from, to) => ({ kind: "agents", status: "done", createdAt: { gte: from, lt: to } });
/**
 * Paying customers whose agents worked in that week and who have no report for it yet.
 * Someone whose agents are still at work waits, so that this morning's changes are in it.
 */
export async function dueUsers(end, from, except, take) {
  if (take < 1) return [];
  const rows = await prisma.user.findMany({
    where: {
      id: { notIn: except }, suspended: false, plan: { not: "free" },
      reports: { none: { weekEnd: end } },
      agents: { none: { active: true, nextRunAt: { lte: new Date() } } },
      AND: [{ jobs: { some: checksIn(from, end) } }, { jobs: { none: { kind: "agents", status: "running" } } }],
    },
    select: { id: true }, orderBy: { id: "asc" }, take,
  });
  return rows.map((r) => r.id);
}
export const latestWeekly = (userId) => prisma.report.findFirst({ where: { userId, weekEnd: { not: null } }, orderBy: { weekEnd: "desc" } });
export const checksBetween = (userId, from, to) => prisma.researchJob.count({ where: { userId, ...checksIn(from, to) } });
export const competitorsChecked = (userId, from) => prisma.competitor.count({ where: { userId, OR: [{ watchedAt: { gte: from } }, { followers: { some: { readAt: { gte: from } } } }] } });
export const openInsights = (userId) => prisma.insight.findMany({ where: { userId, done: false }, select: { title: true }, orderBy: { id: "asc" } });
/** Null when this week's report exists already, or the account was just deleted. */
export const create = (data) => prisma.report.create({ data }).catch((err) => {
  if (["P2002", "P2003"].includes(err.code)) return null;
  throw err;
});
export const notEmailed = (now) => prisma.report.findMany({ where: { emailedAt: null, createdAt: { gt: new Date(now - 36 * 60 * 60 * 1000), lt: new Date(now - 5 * 60 * 1000) }, user: { emailVerifiedAt: { not: null }, suspended: false } }, select: { id: true }, orderBy: { id: "asc" }, take: 100 });
