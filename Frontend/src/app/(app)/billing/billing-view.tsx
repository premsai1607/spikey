"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import { Button, Card, CardTitle, PageHeader, Tag } from "@/components/ui";
import { rs } from "@/lib/format";
import { offerEnds, offerText, planLines, planNames, proPromo } from "@/lib/offer";
import type { Billing, Catalog } from "@/lib/types";
import { BusinessUpgrade } from "../upsells";
import { Subscriptions } from "./subscriptions";

export function BillingView({ billing, catalog, tracked, payments }: { billing: Billing; catalog: Catalog; tracked: number; payments: ReactNode }) {
  const { plan, canBuy, canAddOn } = billing;
  // The offer is for new customers only.
  const promo = billing.canUsePromo ? proPromo(catalog) : null;
  const [upgrading, setUpgrading] = useState(false);
  return (
    <>
      <PageHeader title="Plans and billing" sub={plan === "free" ? "You are on the Free plan. Upgrade to unlock agents and more competitors." : `You are on the ${planNames[plan]} plan.`} />
      {billing.subscriptions.length > 0 && <Subscriptions billing={billing} catalog={catalog} />}
      {plan === "free" && promo && <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-ink px-6 py-[18px] text-white">
        <Tag tone="accent">{promo.label.toUpperCase()}</Tag>
        <div className="flex min-w-[240px] flex-1 flex-col gap-0.5"><h2 className="text-[17px] font-bold">{offerText(promo)}</h2><p className="text-[13px] opacity-70">Use code {promo.code} at checkout. {offerEnds(promo)}</p></div>
        <div><Button variant="block" href="/checkout">Apply {promo.code}</Button></div>
      </section>}
      <div className="grid gap-4 xl:grid-cols-3">
        {catalog.plans.map((p) => {
          const { id, price } = p;
          const now = billing.canUsePromo ? p.salePrice : price;
          const pro = id === "pro";
          return (
            <section key={id} className={`flex flex-col gap-[18px] rounded-[20px] p-7 ${pro ? "bg-ink text-white" : "border border-line bg-white"}`}>
              <div className="flex h-[23px] items-center justify-between"><h2 className="text-lg font-semibold">{planNames[id]}</h2>{pro && <Tag tone="accent">Most popular</Tag>}</div>
              <p className={`flex items-end gap-2 text-sm ${pro ? "text-white/80" : "text-muted"}`}><b className={`text-4xl tracking-[-0.02em] ${pro ? "text-white" : "text-ink"}`}>{rs(now)}</b><span className="pb-0.5">/mo</span>{now < price && <s className="pb-0.5 text-muted"><span className="sr-only">Usually </span>{rs(price)}</s>}</p>
              <ul className="flex flex-col gap-[18px]">{planLines(p).map((t) => <li key={t} className={`flex items-center gap-2.5 text-sm ${pro ? "" : "text-soft"}`}><Icon name="check" className="text-icon-gold" />{t}</li>)}</ul>
              <div className="mt-auto pt-2">
                {id === plan && <Button variant="outline" disabled className="w-full text-ink">Current plan</Button>}
                {pro && plan !== "pro" && canBuy.includes("pro") && <Button variant="block" href="/checkout?plan=pro">{plan === "free" ? "Upgrade to Pro" : "Move to Pro"}</Button>}
                {id === "business" && plan !== "business" && canBuy.includes("business") && <Button variant="dark" onClick={() => setUpgrading(true)}>Upgrade to Business</Button>}
              </div>
            </section>
          );
        })}
      </div>
      {catalog.addOns.length > 0 && <Card className="flex flex-col gap-3.5">
        <h2 className="text-lg font-semibold">Add-ons</h2>
        <div className="grid gap-3 xl:grid-cols-3">{catalog.addOns.map(({ id, name, note, price }) => <div key={id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-app p-4"><div className="flex flex-col gap-0.5"><h3 className="text-sm font-semibold">{name}</h3><p className="text-xs text-soft">{note}</p></div><div className="flex items-center gap-3"><span className="text-sm font-bold text-brand-600">{rs(price)}/mo</span>{billing.addOns.includes(id) ? <Tag tone="success">Added</Tag> : canAddOn && <Button variant="outline" href={`/checkout?addOn=${id}`} aria-label={`Add ${name}`}>Add</Button>}</div></div>)}</div>
      </Card>}
      {payments && <Card className="flex flex-col gap-4"><CardTitle>Payments</CardTitle>{payments}</Card>}
      {plan !== "business" && <BusinessUpgrade catalog={catalog} tracked={tracked} current={plan} open={upgrading} onClose={() => setUpgrading(false)} />}
    </>
  );
}
