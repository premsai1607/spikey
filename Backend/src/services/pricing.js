import { prisma } from "../db/index.js";
import { HttpError } from "../utils/http-error.js";

// Plans, add-ons and promo codes live in the database and are edited in the admin panel.

/** Most competitors one full research run looks at, whatever the plan allows. */
export const RUN_MAX = 20;
/** AI requests a full run may need: each competitor, a few spare suggestions, and 3 for the rest. */
export const fullRunCalls = (competitors) => Math.min(RUN_MAX, competitors ?? RUN_MAX) + 5;

/** What an account may use. Unlimited competitors is Infinity. */
export async function limitsFor({ plan, addOns }, tx = prisma) {
  const { competitors, agents, dailyCalls } = await tx.planConfig.findUniqueOrThrow({ where: { id: plan } });
  const extra = addOns.length ? (await tx.addOn.aggregate({ _sum: { agents: true }, where: { id: { in: addOns } } }))._sum.agents : 0;
  return { competitors: competitors ?? Infinity, agents: agents + (extra ?? 0), dailyCalls };
}

const usable = (promo) => promo && promo.active && !(promo.endsAt && promo.endsAt < new Date()) && !(promo.maxUses !== null && promo.used >= promo.maxUses);
/** Half rupees go to the customer: 50% off Rs 2,999 is Rs 1,499. */
const discountOn = (price, promo) => Math.ceil((price * promo.percent) / 100);

/** The only place an amount is worked out. The browser's own figures are never trusted. */
export async function quote({ plan = null, addOns = [], code = "" }, tx = prisma) {
  // One after the other: a transaction has a single connection.
  const config = plan && (await tx.planConfig.findUniqueOrThrow({ where: { id: plan } }));
  // Every order is a monthly subscription, so something bought once cannot be part of it.
  const available = await tx.addOn.findMany({ where: { active: true, once: false } });
  const found = plan && code.trim() ? await tx.promo.findUnique({ where: { code: code.trim().toUpperCase() } }) : null;
  const picked = addOns.map((id) => {
    const item = available.find((a) => a.id === id);
    if (!item) throw new HttpError(400, "That add-on is not available.");
    return item;
  });
  const planPrice = config ? config.price : 0;
  const promo = usable(found) && found.plans.includes(plan) ? { code: found.code, label: found.label, percent: found.percent, months: found.months } : null;
  const discount = promo ? discountOn(planPrice, promo) : 0;
  const sum = (items) => items.reduce((total, item) => total + item.price, planPrice);
  return { planPrice, promo, discount, today: sum(picked) - discount, monthly: sum(picked) };
}

/** What the public site shows: prices, add-ons on sale and the advertised offer. Other promo codes stay secret. */
export async function publicCatalog() {
  const [plans, addOns, featured] = await Promise.all([
    prisma.planConfig.findMany({ omit: { dailyCalls: true }, orderBy: { id: "asc" } }),
    prisma.addOn.findMany({ where: { active: true, once: false }, omit: { active: true }, orderBy: { id: "asc" } }),
    prisma.promo.findFirst({ where: { featured: true } }),
  ]);
  const promo = usable(featured) ? featured : null;
  return {
    plans: plans.map((p) => ({ ...p, salePrice: promo?.plans.includes(p.id) ? p.price - discountOn(p.price, promo) : p.price })),
    addOns,
    promo: promo && { code: promo.code, label: promo.label, percent: promo.percent, months: promo.months, plans: promo.plans, endsAt: promo.endsAt },
  };
}
