import type { Metadata } from "next";
import { api } from "@/lib/api";
import { proPromo } from "@/lib/offer";
import type { Billing, Catalog, User } from "@/lib/types";
import { SettingsView } from "./settings-view";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings() {
  const [user, members, catalog, { canUsePromo }] = await Promise.all([api<User>("/auth/me"), api<{ name: string; role: string }[]>("/settings/team"), api<Catalog>("/catalog"), api<Billing>("/billing")]);
  return <SettingsView user={user} members={members} percentOff={canUsePromo ? proPromo(catalog)?.percent : undefined} />;
}
