import { env } from "../config/env.js";
import { createSession, findSession } from "../models/session.js";
import { HttpError } from "../utils/http-error.js";

const COOKIE = "spikey_session";
const DAY = 24 * 60 * 60 * 1000;
/** To find the phone and type the code. */
const CODE_TIME = 10 * 60 * 1000;
const VIEW_TIME = 60 * 60 * 1000;
export const cookie = { httpOnly: true, sameSite: "lax", secure: env.production, path: "/" };

export const readToken = (req) => req.headers.cookie?.match(/(?:^|;\s*)spikey_session=([a-f0-9]{64})(?:;|$)/)?.[1];

/** "Remember me" lasts 30 days, and is not offered to admins. Otherwise the cookie goes when the browser closes, or after a day. */
export async function startSession(res, userId, remember) {
  const lifetime = remember ? 30 * DAY : DAY;
  res.cookie(COOKIE, await createSession(userId, lifetime), remember ? { ...cookie, maxAge: lifetime } : cookie);
}

/** After a right password, or Google. Returns false when the code from the person's phone is still needed. */
export async function logIn(res, user, remember = false) {
  if (!user.totpOn) return startSession(res, user.id, remember && !user.isAdmin).then(() => true);
  res.cookie(COOKIE, await createSession(user.id, CODE_TIME, { needsCode: true }), cookie);
  return false;
}

/** Swaps an admin's session for one hour in a customer's account. */
export async function startViewing(res, userId, adminId) {
  res.cookie(COOKIE, await createSession(userId, VIEW_TIME, { adminId }), cookie);
}

export const clearSession = (res) => res.clearCookie(COOKIE, cookie);

export async function requireAuth(req, res, next) {
  const token = readToken(req);
  const session = token && (await findSession(token));
  const lostAdmin = session?.adminId && (!session.admin.isAdmin || session.admin.suspended || !session.admin.totpOn);
  if (!session || session.needsCode || session.user.suspended || lostAdmin) throw new HttpError(401, "Please log in.");
  req.user = session.user;
  /** Set while an admin is using the app as this customer. */
  req.admin = session.admin;
  next();
}

/** For what only the customer may do: spend money or change the login. */
export function customerOnly(req, res, next) {
  if (req.admin) throw new HttpError(403, "You are viewing a customer's account. Only the customer can do this.");
  next();
}

/** Use after requireAuth. Replies 404, so that others cannot tell the admin pages exist. */
export function requireAdmin(req, res, next) {
  if (!req.user.isAdmin) throw new HttpError(404, "Not found.");
  if (!req.user.totpOn) throw new HttpError(403, "Set up two-step login first.");
  next();
}

/** Use after requireAdmin, for what changes the business itself. */
export function requireSuperAdmin(req, res, next) {
  if (!req.user.isSuperAdmin) throw new HttpError(403, "Only a super admin can do this.");
  next();
}
