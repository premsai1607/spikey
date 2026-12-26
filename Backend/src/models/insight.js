import { prisma } from "../db/index.js";

export const list = (userId) => prisma.insight.findMany({ where: { userId }, omit: { userId: true }, orderBy: { id: "asc" } });
/** Swaps the insights that are still open for new ones. Finished ones stay. */
export async function replaceOpen(userId, insights, tx) {
  await tx.insight.deleteMany({ where: { userId, done: false } });
  await tx.insight.createMany({ data: insights.map((i) => ({ ...i, userId })) });
}
export const setDone = async (userId, id, done) => (await prisma.insight.updateMany({ where: { id, userId }, data: { done } })).count > 0;
