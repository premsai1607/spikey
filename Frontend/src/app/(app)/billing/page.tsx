import type { Metadata } from "next";
import { api } from "@/lib/api";
import type { Billing, Catalog, Dashboard } from "@/lib/types";
import { OrderRow } from "../admin/parts";
import { BillingView } from "./billing-view";

export const metadata: Metadata = { title: "Plans and billing" };

export default async function BillingPage() {
  const [billing, catalog, { competitors }] = await Promise.all([api<Billing>("/billing"), api<Catalog>("/catalog"), api<Dashboard>("/dashboard")]);
  const names = (ids: string[]) => ids.map((id) => catalog.addOns.find((a) => a.id === id)?.name ?? id);
  return <BillingView billing={billing} catalog={catalog} tracked={competitors.total} payments={billing.orders.length > 0 && <ul>{billing.orders.map((o) => <OrderRow key={o.id} order={{ ...o, addOns: names(o.addOns) }} />)}</ul>} />;
}
