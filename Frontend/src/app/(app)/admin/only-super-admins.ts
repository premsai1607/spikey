import { notFound } from "next/navigation";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

/** Shows "not found" to ordinary admins. The Backend checks this again on every request. */
export async function onlySuperAdmins() {
  if (!(await api<User>("/auth/me")).isSuperAdmin) notFound();
}
