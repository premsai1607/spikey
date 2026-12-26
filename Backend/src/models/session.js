import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../db/index.js";

const hash = (token) => createHash("sha256").update(token).digest("hex");

/** Only the hash is stored, so a leaked database cannot be used to log in. */
export async function createSession(userId, lifetime, { adminId = null, needsCode = false } = {}) {
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const token = randomBytes(32).toString("hex");
  await prisma.session.create({ data: { tokenHash: hash(token), userId, adminId, needsCode, expiresAt: new Date(Date.now() + lifetime) } });
  return token;
}

export const findSession = (token) => prisma.session.findUnique({ where: { tokenHash: hash(token), expiresAt: { gt: new Date() } }, include: { user: true, admin: true } });
/** Also ends the visits this user is making to customers' accounts as an admin. */
export const deleteSessionsOf = (userId) => prisma.session.deleteMany({ where: { OR: [{ userId }, { adminId: userId }] } });
export const deleteSession = (token) => prisma.session.deleteMany({ where: { tokenHash: hash(token) } });
