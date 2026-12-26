import { day, rs } from "./format";
import type { Subscription } from "./types";

/** When the next payment is, or when it all ends. */
export function subscriptionText({ startsAt, paidUntil, renews, late, months, paidCount, amount }: Subscription) {
  if (late) return "The last payment did not go through. Razorpay tries again over the next days.";
  if (!renews && Date.parse(paidUntil ?? startsAt) < Date.now()) return `Ended on ${day(paidUntil ?? startsAt)}.`;
  if (!renews) return `Ends on ${day(paidUntil ?? startsAt)}. You will not be charged again.`;
  if (!paidCount) return `First payment on ${day(startsAt)}.`;
  const left = months && months - paidCount;
  return `Next payment on ${day(paidUntil!)}.${left ? ` ${left === 1 ? "1 more payment" : `${left} more payments`} of ${rs(amount)}, then the offer ends.` : ""}`;
}
