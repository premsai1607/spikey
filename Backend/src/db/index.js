import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { env } from "../config/env.js";

export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.databaseUrl }) });

/**
 * Runs `fn(tx)` in a transaction that holds a lock on the user's row. Use it to read something, decide, then write:
 * a second request from the same user waits, so it cannot slip past a plan limit or overwrite the first one's change.
 */
export const withUserLock = (userId, fn) =>
  prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    return fn(tx);
  });

/** Turns "this value is already taken" from the database into `error`. */
export const onDuplicate = (error) => (err) => {
  throw err.code === "P2002" ? error : err;
};
