import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { withUserLock } from "../db/index.js";
import { clearLimit, limit } from "../middleware/rate-limit.js";
import { findById, update } from "../models/user.js";
import { HttpError } from "../utils/http-error.js";

// The codes that authenticator apps show (RFC 6238): 6 digits, new every 30 seconds.
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const base32 = (bytes) => {
  const bits = [...bytes].map((b) => b.toString(2).padStart(8, "0")).join("");
  return bits.match(/.{1,5}/g).map((five) => LETTERS[parseInt(five.padEnd(5, "0"), 2)]).join("");
};
const hash = (code) => createHash("sha256").update(code).digest("hex");
const stepNow = () => Math.floor(Date.now() / 30_000);

/** `secret` is in hex. */
export function codeAt(secret, step) {
  const time = Buffer.alloc(8);
  time.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", Buffer.from(secret, "hex")).update(time).digest();
  return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** The step a code belongs to, one earlier or later at most, because clocks differ. Never one that was used before. */
const stepOf = (secret, code, used) => [0, -1, 1].map((d) => stepNow() + d).find((step) => step > (used ?? 0) && timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(code)));

export const off = { totpOn: false, totpSecret: null, totpStep: null, recoveryCodes: [] };

/** Uses up a code from the app, or a recovery code. `change` is saved together with it. */
export async function spendCode(userId, given, { setup = false, change = {} } = {}) {
  if (typeof given !== "string" || given.length > 50) throw new HttpError(400, "Enter the code from your app.");
  // A million possible codes is not many, so few tries are allowed.
  const key = `code:${userId}`;
  limit(key, 5, 15);
  await withUserLock(userId, async (tx) => {
    const user = await findById(userId, tx);
    if (!user?.totpSecret || user.totpOn === setup) throw new HttpError(409, "Two-step login has changed. Reload the page.");
    const code = given.toUpperCase().replace(/[\s-]/g, "");
    const step = /^\d{6}$/.test(code) ? stepOf(user.totpSecret, code, user.totpStep) : undefined;
    const spare = !setup && user.recoveryCodes.includes(hash(code));
    if (!step && !spare) throw new HttpError(403, "This code is wrong or was already used. Wait for the next one and try again.");
    await update(userId, { ...(step ? { totpStep: step } : { recoveryCodes: user.recoveryCodes.filter((c) => c !== hash(code)) }), ...change }, tx);
  });
  clearLimit(key);
}

/** A new secret that is not in use yet. `link` is what the QR code holds. */
export async function begin(user) {
  const bytes = randomBytes(20);
  await withUserLock(user.id, async (tx) => {
    if ((await findById(user.id, tx)).totpOn) throw new HttpError(409, "Two-step login is already on.");
    await update(user.id, { ...off, totpSecret: bytes.toString("hex") }, tx);
  });
  const secret = base32(bytes);
  return { secret, link: `otpauth://totp/${encodeURIComponent(`Spikey:${user.email}`)}?${new URLSearchParams({ secret, issuer: "Spikey" })}` };
}

/** Turns it on with the first code. Returns the recovery codes, which can never be shown again. */
export async function finish(userId, code) {
  const codes = Array.from({ length: 8 }, () => base32(randomBytes(10)));
  await spendCode(userId, code, { setup: true, change: { totpOn: true, recoveryCodes: codes.map(hash) } });
  return codes.map((c) => c.match(/.{4}/g).join("-"));
}
