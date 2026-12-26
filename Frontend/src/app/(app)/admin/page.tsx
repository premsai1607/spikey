import type { Metadata } from "next";
import { Card, CardTitle, PageHeader, Stat } from "@/components/ui";
import { api } from "@/lib/api";
import { day } from "@/lib/format";
import type { AdminOverview } from "@/lib/types";
import { OrderRow, researchKinds, row } from "./parts";

export const metadata: Metadata = { title: "Admin" };

export default async function Admin() {
  const { users, research, failures, orders } = await api<AdminOverview>("/admin/overview");
  return (
    <>
      <PageHeader title="Admin" sub="How Spikey is doing across all accounts." />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        <Stat label="Users" value={String(users.total)} note={`${users.new} new in 7 days, ${users.suspended} suspended`} />
        <Stat label="Paid plans" value={String(users.pro + users.business)} note={`${users.pro} Pro, ${users.business} Business, ${users.free} Free`} />
        <Stat label="AI requests" value={String(research.callsToday)} note="Last 24 hours" />
        <Stat label="Failed research" value={String(research.failed)} note={`Of ${research.runs} runs in 7 days`} />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardTitle>Latest failed research</CardTitle>
          <ul>
            {!failures.length && <li className="text-sm text-soft">Nothing has failed.</li>}
            {failures.map((f) => (
              <li key={f.id} className={row}>
                <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5"><span className="truncate font-semibold">{f.user.email}</span><span className="text-[13px] text-soft">{f.error}</span></div>
                <span className="text-xs text-muted">{researchKinds[f.kind]}, {day(f.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="flex flex-col gap-4">
          <CardTitle>Latest orders</CardTitle>
          <ul>
            {!orders.length && <li className="text-sm text-soft">No orders yet.</li>}
            {orders.map((o) => <OrderRow key={o.id} order={o} who={o.user?.email ?? "Deleted account"} />)}
          </ul>
        </Card>
      </div>
    </>
  );
}
