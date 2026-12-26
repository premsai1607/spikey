import { prisma } from "../db/index.js";

export const find = (userId, tx = prisma) => tx.workspace.findUniqueOrThrow({ where: { userId } });
export const update = (userId, data, tx = prisma) => tx.workspace.update({ where: { userId }, data });
