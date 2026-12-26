import { day } from "./format";
import type { Catalog, CatalogPlan, Promo } from "./types";

export const planNames = { free: "Free", pro: "Pro", business: "Business" };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The lines on a price card. Limits come first, so they always match what the app enforces. */
export const planLines = ({ competitors, agents, features }: CatalogPlan) => [competitors === null ? "Unlimited competitors" : plural(competitors, "competitor"), ...(agents ? [plural(agents, "AI agent")] : []), ...features];

/** "50% off Pro and Business for 3 months" */
export const offerText = ({ percent, months, plans }: Promo) => `${percent}% off ${plans.map((p) => planNames[p]).join(" and ")} for ${plural(months, "month")}`;
export const offerEnds = ({ endsAt }: Promo) => (endsAt ? `Offer ends ${day(endsAt)}.` : "");

export const findAddOn = (catalog: Catalog, id: string) => catalog.addOns.find((a) => a.id === id);
/** The advertised offer, when it is for the Pro plan. */
export const proPromo = ({ promo }: Catalog) => (promo?.plans.includes("pro") ? promo : null);
