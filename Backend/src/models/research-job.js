import { prisma } from "../db/index.js";

const DAY = 24 * 60 * 60 * 1000;
const omit = { userId: true, calls: true };

export const find = (userId, id) => prisma.researchJob.findUnique({ where: { id, userId }, omit });
export const latest = (userId) => prisma.researchJob.findFirst({ where: { userId, kind: "full" }, omit, orderBy: { id: "desc" } });
export const create = (userId, data, tx) => tx.researchJob.create({ data: { ...data, userId }, omit });
export const isRunning = async (userId, kinds, tx) => (await tx.researchJob.count({ where: { userId, status: "running", kind: { in: kinds } } })) > 0;
export const callsToday = async (userId, tx) => (await tx.researchJob.aggregate({ _sum: { calls: true }, where: { userId, createdAt: { gt: new Date(Date.now() - DAY) } } }))._sum.calls ?? 0;
/** Does nothing when the account was deleted in the meantime. */
export const update = (id, data) => prisma.researchJob.updateMany({ where: { id }, data });
/** Research runs inside the server, so whatever was running before a restart is gone. */
export const failInterrupted = () => prisma.researchJob.updateMany({ where: { status: "running" }, data: { status: "failed", calls: 0, error: "The research was interrupted. Please start it again.", finishedAt: new Date() } });
