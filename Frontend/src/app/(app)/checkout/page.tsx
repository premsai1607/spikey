import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import { findAddOn } from "@/lib/offer";
import type { Billing, Catalog, Quote } from "@/lib/types";
import { CheckoutView } from "./checkout-view";
import { quotePath, type Order } from "./quote-path";

export const metadata: Metadata = { title: "Checkout" };

/** /checkout is for Pro, ?plan=business for Business. ?addOn=agents ticks an add-on, or sells it alone to someone with a plan. */
export default async function Checkout({ searchParams }: { searchParams: Promise<{ plan?: string | string[]; addOn?: string | string[] }> }) {
  const [params, billing, catalog] = await Promise.all([searchParams, api<Billing>("/billing"), api<Catalog>("/catalog")]);
  const addOns = typeof params.addOn === "string" && findAddOn(catalog, params.addOn) ? [params.addOn] : [];
  const plan = params.plan === "business" ? "business" : params.plan === "pro" || billing.plan === "free" ? "pro" : null;
  if (plan ? !billing.canBuy.includes(plan) : !addOns.length || !billing.canAddOn || addOns.some((a) => billing.addOns.includes(a))) redirect("/billing");
  const order: Order = { plan, addOns, code: plan && billing.canUsePromo && catalog.promo?.plans.includes(plan) ? catalog.promo.code : "" };
  // Add-ons bought together with the old plan end with it, so they are ticked again. Those bought alone keep running, or were cancelled.
  if (plan) order.addOns = [...new Set([...addOns, ...billing.subscriptions.filter((s) => s.plan).flatMap((s) => s.addOns)])].filter((id) => findAddOn(catalog, id) && !billing.subscriptions.some((s) => !s.plan && s.renews && s.addOns.includes(id)));
  return <CheckoutView key={quotePath(order)} catalog={catalog} initial={await api<Quote>(quotePath(order))} initialOrder={order} />;
}
