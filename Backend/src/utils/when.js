// Everything is shown in Indian time, and agents run on it.
const format = (options) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...options });
const date = format({ day: "numeric", month: "short" });
const weekday = format({ weekday: "short", day: "numeric", month: "short" });
const clock = format({ hour: "2-digit", minute: "2-digit", hour12: false });
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Calendar days from `then` to `now` in India. Negative when `then` is still to come. */
const daysAgo = (then, now) => Math.round((Date.parse(isoDay.format(now)) - Date.parse(isoDay.format(then))) / DAY);

export function ago(then, now = new Date()) {
  const minutes = Math.floor((now - then) / MINUTE);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const days = daysAgo(then, now);
  return days < 1 ? `${Math.floor(minutes / 60)}h ago` : days === 1 ? "Yesterday" : date.format(then);
}

/** The heading an alert is listed under. */
export function dayGroup(then, now = new Date()) {
  const days = daysAgo(then, now);
  return days < 1 ? "TODAY" : days === 1 ? "YESTERDAY" : days < 7 ? "EARLIER THIS WEEK" : "OLDER";
}

export function until(then, now = new Date()) {
  if (then <= now) return "In a minute";
  const days = -daysAgo(then, now);
  return `${days < 1 ? "Today" : days === 1 ? "Tomorrow" : weekday.format(then)}, ${clock.format(then)}`;
}

/** The next 9:00 in India (3:30 UTC). Weekly agents run on Mondays. */
export function nextRun(frequency, from = new Date()) {
  const next = new Date(from);
  next.setUTCHours(3, 30, 0, 0);
  while (next <= from || (frequency === "Weekly" && next.getUTCDay() !== 1)) next.setUTCDate(next.getUTCDate() + 1);
  return next;
}

/** "28 Dec" */
export const dayMonth = (then) => date.format(then);

/** The last Monday, 10:00 in India (4:30 UTC): an hour after the agents started. Weekly reports are written then. */
export function weekEnd(now = new Date()) {
  const end = new Date(now);
  end.setUTCHours(4, 30, 0, 0);
  while (end > now || end.getUTCDay() !== 1) end.setUTCDate(end.getUTCDate() - 1);
  return end;
}
