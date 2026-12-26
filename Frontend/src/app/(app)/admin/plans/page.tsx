import type { Metadata } from "next";
import { CardTitle, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { AdminCatalog } from "@/lib/types";
import { onlySuperAdmins } from "../only-super-admins";
import { AddOnForm, PlanForm } from "./forms";

export const metadata: Metadata = { title: "Plans and prices" };

export default async function Plans() {
  await onlySuperAdmins();
  const { plans, addOns } = await api<AdminCatalog>("/admin/catalog");
  return (
    <>
      <PageHeader title="Plans and prices" sub="Changes show on the website and apply to every account as soon as you save." />
      <div className="grid items-start gap-4 xl:grid-cols-3">{plans.map((p) => <PlanForm key={p.id} plan={p} />)}</div>
      <CardTitle>Add-ons</CardTitle>
      <div className="grid items-start gap-4 md:grid-cols-2">{addOns.map((a) => <AddOnForm key={a.id} addOn={a} />)}</div>
    </>
  );
}
