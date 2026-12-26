import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../db/index.js";

const hash = (token) => createHash("sha256").update(token).digest("hex");

export async function create(kind, user, minutes) {
  await prisma.emailToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const token = randomBytes(32).toString("hex");
  await prisma.emailToken.create({ data: { tokenHash: hash(token), kind, userId: user.id, email: user.email, expiresAt: new Date(Date.now() + minutes * 60_000) } });
  return token;
}

/** Uses a link up and returns its user. Null when it is unknown, too old, used before, or for an earlier address. */
export async function use(kind, token) {
  const where = { tokenHash: hash(token), kind, expiresAt: { gt: new Date() } };
  const row = await prisma.emailToken.findUnique({ where, include: { user: true } });
  // Two clicks at once: only the one that deletes the row may go on.
  if (!row || !(await prisma.emailToken.deleteMany({ where })).count) return null;
  return row.user.email === row.email && !row.user.suspended ? row.user : null;
}

export const removeAll = (userId, kind) => prisma.emailToken.deleteMany({ where: { userId, kind } });
