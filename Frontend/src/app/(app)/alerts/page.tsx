import type { Metadata } from "next";
import { api } from "@/lib/api";
import type { Alert, User } from "@/lib/types";
import { AlertsView } from "./alerts-view";

export const metadata: Metadata = { title: "Alerts" };

export default async function Alerts() {
  const [alerts, user] = await Promise.all([api<Alert[]>("/alerts"), api<User>("/auth/me")]);
  return <AlertsView alerts={alerts} user={user} />;
}
