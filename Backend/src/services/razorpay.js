import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { HttpError } from "../utils/http-error.js";

const API = "https://api.razorpay.com/v1";

async function call(method, path, body) {
  let status = "no answer";
  let answer;
  try {
    const res = await fetch(API + path, {
      method,
      headers: { authorization: `Basic ${Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString("base64")}`, ...(body && { "content-type": "application/json" }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    status = res.status;
    answer = await res.json();
    if (res.ok) return answer;
  } catch {
    // Reported below, together with refusals.
  }
  console.error(`Razorpay ${method} ${path}: ${status} ${answer?.error?.description ?? ""}`);
  throw new HttpError(502, "Our payment provider did not accept this. Please try again in a minute.");
}

const id = (value) => encodeURIComponent(value);

/** `amount` is in whole rupees here. Razorpay counts in paise. */
export const createPlan = (name, amount) => call("POST", "/plans", { period: "monthly", interval: 1, item: { name, amount: amount * 100, currency: "INR" } });
export const createSubscription = (data) => call("POST", "/subscriptions", data);
export const getSubscription = (subscription) => call("GET", `/subscriptions/${id(subscription)}`);
/** Stops every further charge at once. This cannot be undone. */
export const cancelSubscription = (subscription) => call("POST", `/subscriptions/${id(subscription)}/cancel`, { cancel_at_cycle_end: false });
/** Every paid month, as { paymentId, amount in rupees, paidAt }. */
export async function paymentsOf(subscription) {
  const { items } = await call("GET", `/invoices?subscription_id=${id(subscription)}&count=100`);
  return items.filter((i) => i.status === "paid" && i.payment_id).map((i) => ({ paymentId: i.payment_id, amount: Math.round(i.amount_paid / 100), createdAt: new Date(i.paid_at * 1000) }));
}

/** Whether `signature` was made by someone who knows `secret`. */
function signed(content, secret, signature) {
  if (typeof signature !== "string") return false;
  const [ours, theirs] = [createHmac("sha256", secret).update(content).digest("hex"), signature].map((s) => Buffer.from(s));
  return ours.length === theirs.length && timingSafeEqual(ours, theirs);
}
export const isPayment = (paymentId, subscription, signature) => signed(`${paymentId}|${subscription}`, env.razorpay.keySecret, signature);
export const isWebhook = (rawBody, signature) => signed(rawBody, env.razorpay.webhookSecret, signature);
