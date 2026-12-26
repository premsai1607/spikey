import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { AdminAccount, User } from "@/lib/types";
import { onlySuperAdmins } from "../only-super-admins";
import { AdminList } from "./admin-list";

export const metadata: Metadata = { title: "Admins" };

export default async function Admins() {
  await onlySuperAdmins();
  const [admins, me] = await Promise.all([api<AdminAccount[]>("/admin/admins"), api<User>("/auth/me")]);
  return (
    <>
      <PageHeader title="Admins" sub="Choose who can open this panel, and what they can do." />
      <AdminList admins={admins} myId={me.id} />
    </>
  );
}
