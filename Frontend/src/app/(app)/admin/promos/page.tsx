import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { AdminCatalog } from "@/lib/types";
import { onlySuperAdmins } from "../only-super-admins";
import { PromoList } from "./promo-list";

export const metadata: Metadata = { title: "Promo codes" };

export default async function Promos() {
  await onlySuperAdmins();
  const { promos } = await api<AdminCatalog>("/admin/catalog");
  return (
    <>
      <PageHeader title="Promo codes" sub="The advertised offer appears on the website, in the app and at checkout. Other codes work but stay private." />
      <PromoList promos={promos} />
    </>
  );
}
