import { HttpError } from "./http-error.js";

export function text(value, label, { max = 200, optional = false } = {}) {
  if (optional && (value === undefined || value === "")) return "";
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, `${label} is required.`);
  // PostgreSQL cannot store the null character.
  if (value.includes("\0")) throw new HttpError(400, `${label} contains an invalid character.`);
  if (value.length > max) throw new HttpError(400, `${label} is too long (${max} characters at most).`);
  return value.trim();
}

/** A website address, stored without "https://". */
export function site(value, label, options) {
  const v = text(value, label, options);
  if (!v) return "";
  const url = URL.parse(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  if (!url || url.username || !/\.[a-z0-9-]{2,}$/i.test(url.hostname)) throw new HttpError(400, `${label}: enter an address such as company.com.`);
  return (url.host + url.pathname).replace(/\/$/, "");
}

export function email(value) {
  const v = text(value, "Email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new HttpError(400, "Enter a valid email address.");
  return v;
}

export function password(value) {
  if (typeof value !== "string" || value.length < 8 || value.length > 200) throw new HttpError(400, "Password must be 8 to 200 characters.");
  return value;
}

export function boolean(value, label) {
  if (typeof value !== "boolean") throw new HttpError(400, `${label} must be true or false.`);
  return value;
}

export function integer(value, label, { min = 0, max = 10_000_000 } = {}) {
  if (!Number.isInteger(value) || value < min || value > max) throw new HttpError(400, `${label} must be a whole number from ${min} to ${max}.`);
  return value;
}

/** A list of unique strings, optionally limited to `allowed`. */
export function list(value, label, { allowed, min = 0, max = 50 } = {}) {
  if (!Array.isArray(value) || value.length < min || value.length > max) throw new HttpError(400, min ? `Pick at least ${min} for ${label}.` : `${label} is not a valid list.`);
  const items = [...new Set(value.map((v) => text(v, label)))];
  const unknown = allowed && items.find((v) => !allowed.includes(v));
  if (unknown) throw new HttpError(400, `${label}: "${unknown}" is not an option.`);
  return items;
}
