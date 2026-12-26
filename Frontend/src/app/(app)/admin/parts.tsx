import Link from "next/link";
import { Button, Tag } from "@/components/ui";
import { day, rs } from "@/lib/format";
import { planNames } from "@/lib/offer";
import type { AdminLog, AdminOrder } from "@/lib/types";

export const row = "flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line py-3 text-sm first:border-0 first:pt-0";
export const researchKinds: Record<string, string> = { full: "Full research", insights: "New insights", competitor: "One competitor", agents: "Agent check", report: "Weekly report" };

export function OrderRow({ order: o, who }: { order: AdminOrder; who?: string }) {
  const items = [o.plan && `${planNames[o.plan as keyof typeof planNames]} plan`, ...o.addOns, o.promoCode && `code ${o.promoCode}`].filter(Boolean).join(", ");
  return (
    <li className={row}>
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">{who && <span className="truncate font-semibold">{who}</span>}<span className="text-[13px] text-soft">{items}, {day(o.createdAt)}</span></div>
      {o.status === "test" && <Tag tone="warning">Test, not paid</Tag>}<b className="font-semibold">{rs(o.amount)}</b>
    </li>
  );
}

const time = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function LogRow({ entry: e, account = true }: { entry: AdminLog; account?: boolean }) {
  return (
    <li className={row}>
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
        <span className="font-semibold">{e.action}{account && e.targetUserId && <span className="font-normal text-soft">: {e.email ? <Link href={`/admin/users/${e.targetUserId}`} className="text-brand-600 hover:underline">{e.email}</Link> : `deleted account ${e.targetUserId}`}</span>}</span>
        {e.detail && <span className="text-[13px] break-words text-soft">{e.detail}</span>}
      </div>
      <span className="text-xs text-muted">{e.admin}, {time(e.createdAt)}</span>
    </li>
  );
}

export function Pager({ page, pages, link }: { page: number; pages: number; link: (n: number) => string }) {
  if (pages < 2) return null;
  return <nav aria-label="Pages" className="flex items-center gap-3 text-sm text-soft">{page > 1 && <Button href={link(page - 1)} variant="outline">Previous</Button>}Page {page} of {pages}{page < pages && <Button href={link(page + 1)} variant="outline">Next</Button>}</nav>;
}
