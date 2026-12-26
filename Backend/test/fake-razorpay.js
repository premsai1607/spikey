// Answers instead of api.razorpay.com. Tests read and change `subscriptions` to play the customer, the bank and time.
import { createHmac } from "node:crypto";

export const subscriptions = new Map();
export const plans = new Map();
export const fake = { down: false, calls: [] };
const MONTH = 30 * 24 * 60 * 60;
const seconds = () => Math.floor(Date.now() / 1000);
const real = globalThis.fetch;

/** The bank pays one month, starting where the last one ended. */
export function charge(id) {
  const s = subscriptions.get(id);
  s.current_start = s.current_end ?? s.start_at ?? seconds();
  s.current_end = s.current_start + MONTH;
  s.paid_count++;
  s.status = s.paid_count >= s.total_count ? "completed" : "active";
  const payment = `pay_${id}_${s.paid_count}`;
  s.invoices.push({ status: "paid", payment_id: payment, amount_paid: plans.get(s.plan_id).item.amount, paid_at: seconds() });
  return payment;
}
/** The customer finishes the payment window. Returns what the browser gets. */
export function pay(id) {
  const s = subscriptions.get(id);
  if (s.status !== "created") throw new Error(`Cannot pay a ${s.status} subscription`);
  let payment = `pay_${id}_0`;
  if (s.start_at) s.status = "authenticated";
  else payment = charge(id);
  return { razorpay_payment_id: payment, razorpay_subscription_id: id, razorpay_signature: createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${payment}|${id}`).digest("hex") };
}

function answer(method, path, body) {
  if (fake.down) return [500, { error: { description: "down" } }];
  fake.calls.push(`${method} ${path}`);
  if (method === "POST" && path === "/plans") {
    const plan = { id: `plan_${plans.size + 1}`, ...body };
    plans.set(plan.id, plan);
    return [200, plan];
  }
  if (method === "POST" && path === "/subscriptions") {
    if (!plans.has(body.plan_id)) return [400, { error: { description: "The id provided does not exist" } }];
    const id = `sub_${subscriptions.size + 1}`;
    subscriptions.set(id, { id, status: "created", paid_count: 0, current_start: null, current_end: null, invoices: [], ...body });
    return [200, subscriptions.get(id)];
  }
  if (path.startsWith("/invoices")) return [200, { items: subscriptions.get(new URLSearchParams(path.split("?")[1]).get("subscription_id")).invoices }];
  const [, , id, action] = path.split("/");
  const s = subscriptions.get(id);
  if (!s) return [400, { error: { description: "The id provided does not exist" } }];
  if (action === "cancel") {
    if (["cancelled", "completed", "expired"].includes(s.status)) return [400, { error: { description: `Subscription is not cancellable in ${s.status} status.` } }];
    s.status = "cancelled";
  }
  return [200, s];
}

globalThis.fetch = async (url, options = {}) => {
  if (!String(url).startsWith("https://api.razorpay.com/v1")) return real(url, options);
  const [status, body] = answer(options.method, String(url).slice("https://api.razorpay.com/v1".length), options.body && JSON.parse(options.body));
  return new Response(JSON.stringify(body), { status });
};
