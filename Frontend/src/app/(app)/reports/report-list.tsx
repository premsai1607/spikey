"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Tabs } from "@/components/controls";
import { Button, IconTile, Tag } from "@/components/ui";
import { send } from "@/lib/send";
import type { Report } from "@/lib/types";

const types = ["Weekly", "Monthly", "Custom"];

export function ReportTabs({ reports, children }: { reports: Report[]; children?: React.ReactNode }) {
  const router = useRouter();
  const [tab, setTab] = useState("All");
  const view = async (r: Report) => {
    // Opening the report matters more than the "Read" label, so a failure here is ignored.
    if (!r.isRead) await send("POST", `/reports/${r.id}/read`).catch(() => {});
    router.push(`/reports/${r.id}`);
  };
  return (
    <>
      <Tabs active={tab} onChange={setTab} items={[{ label: "All", count: reports.length }, ...types.map((label) => ({ label, count: reports.filter((r) => r.type === label).length })).filter((t) => t.count)]} />
      <div className={`grid items-start gap-4 ${children ? "xl:grid-cols-[minmax(0,1fr)_330px]" : ""}`}>
        <ul className="rounded-2xl border border-line bg-white p-2">
          {reports.filter((r) => tab === "All" || r.type === tab).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 border-t border-line p-4 first:border-0">
              <IconTile name="doc" tone={r.isRead ? "neutral" : "brand"} className="size-11" size={22} />
              <div className="flex min-w-[200px] flex-1 flex-col gap-[3px]"><h2 className="text-[15px] font-semibold">{r.title}</h2><p className="text-[13px] text-soft">{r.meta}</p></div>
              <span className="text-xs text-muted">{r.date}</span><Tag>{r.isRead ? "Read" : "New"}</Tag>
              <Button variant="outline" className="py-[7px]" aria-label={`View ${r.title}`} onClick={() => view(r)}>View</Button>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </>
  );
}
