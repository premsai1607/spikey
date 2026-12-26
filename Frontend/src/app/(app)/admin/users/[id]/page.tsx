import type { Metadata } from "next";
import { Card, CardTitle, PageHeader, Stat, Tag } from "@/components/ui";
import { api } from "@/lib/api";
import { day, rs } from "@/lib/format";
import { planNames } from "@/lib/offer";
import type { AdminUserDetail, User } from "@/lib/types";
import { LogRow, OrderRow, researchKinds, row } from "../../parts";
import { subscriptionText } from "@/lib/subscription";
import { AccountControls } from "../account-controls";
import { DangerZone } from "./danger-zone";

export const metadata: Metadata = { title: "User" };

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  const [u, me] = await Promise.all([params.then(({ id }) => api<AdminUserDetail>(`/admin/users/${encodeURIComponent(id)}`)), api<User>("/auth/me")]);
  const none = (text: string) => <li className="text-sm text-soft">{text}</li>;
  return (
    <>
      <PageHeader title={<span className="flex flex-wrap items-center gap-2.5">{u.name}{u.isAdmin && <Tag tone="brand">Admin</Tag>}{u.suspended && <Tag tone="danger">Suspended</Tag>}</span>} sub={[u.email, u.company, u.website, `Joined ${day(u.createdAt)}`].filter(Boolean).join("  ·  ")} back={{ href: "/admin/users", label: "Back to users" }} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        <Stat label="Competitors" value={String(u.counts.competitors)} />
        <Stat label="Insights" value={String(u.counts.insights)} />
        <Stat label="AI agents" value={String(u.counts.agents)} />
        <Stat label="AI requests" value={String(u.callsToday)} note="Last 24 hours" />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4"><CardTitle>Plan and access</CardTitle><AccountControls key={`${u.plan}${u.suspended}`} user={u} isSuper={me.isSuperAdmin} />{u.addOns.length > 0 && <p className="text-[13px] text-soft">Add-ons: {u.addOns.join(", ")}</p>}
            {u.subscriptions.length > 0 && <ul>{u.subscriptions.map((s) => <li key={s.id} className={row}><div className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5"><span className="font-semibold">{[s.plan && planNames[s.plan], ...s.addOns].filter(Boolean).join(" + ")}, {rs(s.amount)}/mo</span><span className="text-[13px] text-soft">{subscriptionText(s)}</span></div>{s.test && <Tag tone="warning">Test, not paid</Tag>}<Tag tone={s.late ? "danger" : s.renews ? "success" : "neutral"}>{s.status}</Tag></li>)}</ul>}
          </Card>
          <Card className="flex flex-col gap-4"><CardTitle>Research</CardTitle><ul>{!u.research.length && none("No research yet.")}{u.research.map((r) => <li key={r.id} className={row}><div className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5"><span className="font-semibold">{researchKinds[r.kind]}</span>{r.error && <span className="text-[13px] text-soft">{r.error}</span>}</div><Tag tone={r.status === "done" ? "success" : r.status === "failed" ? "danger" : "info"}>{r.status === "done" ? "Done" : r.status === "failed" ? "Failed" : "Running"}</Tag><span className="text-xs text-muted">{day(r.createdAt)}</span></li>)}</ul></Card>
        </div>
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4"><CardTitle>Orders</CardTitle><ul>{!u.orders.length && none("No orders yet.")}{u.orders.map((o) => <OrderRow key={o.id} order={o} />)}</ul></Card>
          <Card className="flex flex-col gap-4"><CardTitle>Admin history</CardTitle><ul>{!u.history.length && none("No admin has changed this account.")}{u.history.map((e) => <LogRow key={e.id} entry={e} account={false} />)}</ul></Card>
          {!u.isAdmin && <DangerZone id={u.id} email={u.email} suspended={u.suspended} canDelete={me.isSuperAdmin} />}
        </div>
      </div>
    </>
  );
}
