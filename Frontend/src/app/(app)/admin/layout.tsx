import { notFound } from "next/navigation";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { AdminNav } from "./admin-nav";
import { TwoStepSetup } from "./two-step-setup";

/** The Backend checks this again on every admin request. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await api<User>("/auth/me");
  if (!me.isAdmin) notFound();
  if (!me.twoStep) return <TwoStepSetup hasPassword={me.hasPassword} />;
  return <><AdminNav isSuper={me.isSuperAdmin} />{children}</>;
}
