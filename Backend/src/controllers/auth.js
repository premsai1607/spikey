import { randomBytes } from "node:crypto";
import { env } from "../config/env.js";
import { clearSession, cookie, logIn, readToken, startSession } from "../middleware/auth.js";
import { clearLimit, limit } from "../middleware/rate-limit.js";
import { deleteSession, deleteSessionsOf } from "../models/session.js";
import * as Token from "../models/email-token.js";
import { findByEmail, publicUser, update } from "../models/user.js";
import { createAccount, googleAccount } from "../services/accounts.js";
import { canEmail, inBackground, sendNotice, sendReset, sendVerification } from "../services/email.js";
import { loginUrl, whoIs } from "../services/google.js";
import { HttpError } from "../utils/http-error.js";
import { checkPassword, hashPassword } from "../utils/password.js";
import * as validate from "../utils/validate.js";

// Checked when the email is unknown, so the reply takes as long as for a real account.
const dummyHash = await hashPassword("no such account");

export async function signup(req, res) {
  const { name, email, password } = req.body;
  const account = { name: validate.text(name, "Full name"), email: validate.email(email), password: validate.password(password) };
  limit(`signup:${req.ip}`, 10, 60);
  const user = await createAccount(account);
  await startSession(res, user.id, false);
  res.status(201).json(publicUser(user));
  if (canEmail()) inBackground(() => sendVerification(user));
}

export async function login(req, res) {
  const email = validate.email(req.body.email);
  const password = validate.text(req.body.password, "Password") && req.body.password;
  // The first limit stops guessing without letting a stranger lock the owner out. The others stop guessing
  // many accounts from one address, and one account from many addresses.
  const own = `login:${req.ip}:${email}`;
  limit(own, 10, 15);
  limit(`login-from:${req.ip}`, 100, 15);
  limit(`login-to:${email}`, 100, 15);
  const user = await findByEmail(email);
  const ok = await checkPassword(password, user?.passwordHash ?? dummyHash);
  // The second check matters for accounts without a password: those were compared with the dummy.
  if (!user?.passwordHash || !ok) throw new HttpError(401, "Wrong email or password.");
  clearLimit(own);
  if (user.suspended) throw new HttpError(403, "This account is suspended. Please contact support.");
  res.json((await logIn(res, user, req.body.remember === true)) ? publicUser(user) : { twoStep: true });
}

const GOOGLE_COOKIE = "spikey_google";
const googleCookie = { ...cookie, path: "/api/auth/google" };

/** Sends the browser to Google. The cookie proves later that the same browser came back. */
export function startGoogle(req, res) {
  if (!env.google) return res.redirect("/login#google-off");
  const [state, nonce] = [randomBytes(32).toString("hex"), randomBytes(32).toString("hex")];
  res.cookie(GOOGLE_COOKIE, `${state}.${nonce}`, { ...googleCookie, maxAge: 10 * 60 * 1000 });
  res.redirect(loginUrl({ state, nonce }));
}

/** Google sends the browser back here. Every way out is a page, because a person is looking at it. */
export async function finishGoogle(req, res) {
  const [, state, nonce] = req.headers.cookie?.match(/(?:^|;\s*)spikey_google=([a-f0-9]{64})\.([a-f0-9]{64})(?:;|$)/) ?? [];
  res.clearCookie(GOOGLE_COOKIE, googleCookie);
  // They pressed Cancel.
  if (req.query.error === "access_denied") return res.redirect("/login");
  try {
    limit(`google:${req.ip}`, 30, 15);
    if (!env.google || !state || req.query.state !== state || typeof req.query.code !== "string") throw new HttpError(400, "This login was not started here.");
    const { user, isNew, lostPassword } = await googleAccount(await whoIs(req.query.code, nonce));
    if (user.suspended) return res.redirect("/login#google-suspended");
    if (!(await logIn(res, user))) return res.redirect("/two-step");
    res.redirect(isNew ? "/onboarding/website" : "/dashboard");
    if (isNew && !user.emailVerifiedAt && canEmail()) inBackground(() => sendVerification(user));
    if (lostPassword && canEmail()) inBackground(() => sendNotice(user.email, "password"));
  } catch (err) {
    if (!(err instanceof HttpError)) console.error(err);
    res.redirect(err.status === 409 ? "/login#google-email" : "/login#google-failed");
  }
}

export async function logout(req, res) {
  const token = readToken(req);
  if (token) await deleteSession(token);
  clearSession(res);
  res.status(204).end();
}

export const me = (req, res) => res.json({ ...publicUser(req.user), viewedBy: req.admin?.name ?? null });

/** Takes an admin from a customer's account back to their own. */
export async function stopViewing(req, res) {
  if (!req.admin) throw new HttpError(400, "You are in your own account.");
  await deleteSession(readToken(req));
  await startSession(res, req.admin.id, false);
  res.status(204).end();
}

const needEmail = () => {
  if (!canEmail()) throw new HttpError(501, "Email is not set up yet. Please contact support.");
};
const linkToken = (value) => {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) throw new HttpError(400, badLink);
  return value;
};
const badLink = "This link is no longer valid. Ask for a new one.";

/** Replies the same whether or not the account exists. */
export async function forgotPassword(req, res) {
  needEmail();
  const email = validate.email(req.body.email);
  limit(`forgot-from:${req.ip}`, 10, 60);
  limit(`forgot-to:${email}`, 3, 60);
  res.status(204).end();
  inBackground(async () => {
    const user = await findByEmail(email);
    if (user && !user.suspended) await sendReset(user);
  });
}

/** Sets a new password with the link from the email, and logs out every device. */
export async function resetPassword(req, res) {
  const token = linkToken(req.body.token);
  const password = validate.password(req.body.password);
  limit(`reset:${req.ip}`, 20, 60);
  const user = await Token.use("reset", token);
  if (!user) throw new HttpError(400, badLink);
  await update(user.id, {
    passwordHash: await hashPassword(password),
    // The first proof of who owns this address. Whoever linked a Google account before that may be someone else.
    ...(!user.emailVerifiedAt && { emailVerifiedAt: new Date(), googleId: null }),
  });
  await Promise.all([deleteSessionsOf(user.id), Token.removeAll(user.id, "reset")]);
  clearSession(res);
  res.status(204).end();
  inBackground(() => sendNotice(user.email, "password"));
}

/** Works without being logged in: people open the link on another device. */
export async function confirmEmail(req, res) {
  const token = linkToken(req.body.token);
  limit(`confirm:${req.ip}`, 20, 60);
  const user = await Token.use("verify", token);
  if (!user) throw new HttpError(400, badLink);
  await update(user.id, { emailVerifiedAt: new Date() });
  res.status(204).end();
}

export async function resendConfirmation(req, res) {
  needEmail();
  if (req.user.emailVerifiedAt) throw new HttpError(409, "Your email is already confirmed.");
  limit(`confirm-to:${req.user.id}`, 3, 60);
  await sendVerification(req.user);
  res.status(204).end();
}
