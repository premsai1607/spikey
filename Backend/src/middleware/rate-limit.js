import { HttpError } from "../utils/http-error.js";

const attempts = new Map();

/** Counts one attempt for `key`, and refuses it when `max` were already made in the last `minutes`. */
// shortcut: kept in memory, so it resets on restart and is per process. Move to the database when running several servers.
export function limit(key, max, minutes) {
  const now = Date.now();
  for (const [k, entry] of attempts) if (entry.until < now) attempts.delete(k);
  const entry = attempts.get(key) ?? { count: 0, until: now + minutes * 60 * 1000 };
  if (entry.count >= max) throw new HttpError(429, `Too many attempts. Try again in ${Math.ceil((entry.until - now) / 60_000)} minutes.`);
  entry.count++;
  attempts.set(key, entry);
}

export const clearLimit = (key) => attempts.delete(key);
