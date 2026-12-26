import { prisma } from "../db/index.js";
import { readToken, startSession } from "../middleware/auth.js";
import { record } from "../models/admin.js";
import { deleteSession, deleteSessionsOf, findSession } from "../models/session.js";
import { publicUser } from "../models/user.js";
import { confirmPassword } from "../services/accounts.js";
import { canEmail, inBackground, sendNotice } from "../services/email.js";
import { begin, finish, off, spendCode } from "../services/two-step.js";
import { HttpError } from "../utils/http-error.js";

/** The second half of a login: the password, or Google, was right. */
export async function login(req, res) {
  const token = readToken(req);
  const session = token && (await findSession(token));
  if (!session?.needsCode || session.user.suspended) throw new HttpError(401, "This took too long. Log in again.");
  await spendCode(session.userId, req.body.code);
  await deleteSession(token);
  await startSession(res, session.userId, false);
  res.json(publicUser(session.user));
}

export async function start(req, res) {
  if (!req.user.isAdmin) throw new HttpError(403, "Two-step login is for admin accounts.");
  await confirmPassword(req.user, req.body.currentPassword);
  res.json(await begin(req.user));
}

/** Logs out every other device, because those came in without a code. */
export async function confirm(req, res) {
  const recoveryCodes = await finish(req.user.id, req.body.code);
  await deleteSessionsOf(req.user.id);
  await startSession(res, req.user.id, false);
  await record(prisma, req.user.id, "Turned on two-step login", { targetUserId: req.user.id });
  res.json({ recoveryCodes });
  if (canEmail()) inBackground(() => sendNotice(req.user.email, "two-step login"));
}

/** For a new phone. The admin area stays closed until it is set up again. */
export async function remove(req, res) {
  await confirmPassword(req.user, req.body.currentPassword);
  await spendCode(req.user.id, req.body.code, { change: off });
  await record(prisma, req.user.id, "Turned off two-step login", { targetUserId: req.user.id });
  res.status(204).end();
  if (canEmail()) inBackground(() => sendNotice(req.user.email, "two-step login"));
}
