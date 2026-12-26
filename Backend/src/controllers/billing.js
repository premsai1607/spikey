import { env } from "../config/env.js";
import { prisma } from "../db/index.js";
import * as billing from "../services/billing.js";
import { isWebhook } from "../services/razorpay.js";
import { HttpError } from "../utils/http-error.js";
import * as validate from "../utils/validate.js";

export const show = async (req, res) => res.json(await billing.status(req.user));

/** GET /billing/quote?plan=pro&addOns=agents&code=XMAS50. plan=none is for add-ons only. */
export async function quote(req, res) {
  const { plan = "pro", addOns = "", code = "" } = req.query;
  if ([plan, addOns, code].some((v) => typeof v !== "string")) throw new HttpError(400, "Send plan, addOns and code once each.");
  res.json(await billing.price(req.user, { plan: plan === "none" ? null : plan, addOns: [...new Set(addOns.split(",").filter(Boolean))], code }));
}

export async function createOrder(req, res) {
  const plan = req.body.plan ?? null;
  const addOns = [...new Set(validate.list(req.body.addOns ?? [], "Add-ons"))];
  const code = validate.text(req.body.code, "Promo code", { optional: true });
  if (!plan && !addOns.length) throw new HttpError(400, "Your order is empty.");
  res.status(201).json(await billing.buy(req.user.id, { plan, addOns, code, expected: req.body.expected }));
}

export async function confirm(req, res) {
  res.json({ active: await billing.confirm(req.user.id, req.body) });
}

export async function cancel(req, res) {
  const { id } = req.body;
  if (id !== undefined && !Number.isInteger(id)) throw new HttpError(400, "Unknown subscription.");
  await billing.cancel(req.user, id);
  res.status(204).end();
}

/** Razorpay calls this. `req.body` is the raw text, because the signature is over the exact bytes. */
export async function webhook(req, res) {
  if (!env.razorpay || !Buffer.isBuffer(req.body) || !isWebhook(req.body, req.headers["x-razorpay-signature"])) throw new HttpError(400, "Bad signature.");
  const id = JSON.parse(req.body).payload?.subscription?.entity?.id;
  const row = typeof id === "string" && (await prisma.subscription.findUnique({ where: { providerId: id } }));
  // An error here makes Razorpay send it again. One we do not know, such as another site's, would only fail again.
  if (row) await billing.sync(row);
  res.json({ ok: true });
}
