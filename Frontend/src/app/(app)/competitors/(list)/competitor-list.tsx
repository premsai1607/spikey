"use client";

import Link from "next/link";
import { useState } from "react";
import { Tabs } from "@/components/controls";
import { Bar, Letter, Tag } from "@/components/ui";
import type { Competitor } from "@/lib/types";

const barColor = (overlap: number) => (overlap >= 70 ? "bg-danger-600" : overlap >= 50 ? "bg-warning-600" : "bg-success-600");

const types = ["Direct", "Indirect", "International"];

export function CompetitorList({ competitors }: { competitors: Competitor[] }) {
  const [tab, setTab] = useState("All");
  const shown = competitors.filter((c) => tab === "All" || c.type === tab);
  return (
    <>
      <Tabs active={tab} onChange={setTab} items={[{ label: "All", count: competitors.length }, ...types.map((label) => ({ label, count: competitors.filter((c) => c.type === label).length }))]} />
      <div className="grid items-start gap-4 md:grid-cols-2 lg:gap-y-6 xl:grid-cols-3">
        {shown.map((c) => (
          <article key={c.id} className="relative flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-4 hover:border-brand-600 lg:p-5">
            <div className="flex items-center gap-3">
              <Letter className="size-11 rounded-xl text-lg">{c.name[0]}</Letter>
              <div className="flex min-w-0 flex-1 flex-col gap-px">
                <h2 className="text-base font-semibold"><Link href={`/competitors/${c.slug}`} className="after:absolute after:inset-0">{c.name}</Link></h2>
                <p className="text-[13px] text-muted">{c.site}</p>
              </div>
              <Tag>{c.type}</Tag>
            </div>
            <p className="text-sm/5 text-soft">{c.summary ?? "Added by you. Not researched yet."}</p>
            {c.overlap !== null && c.threat && (
              <>
            <dl className="grid grid-cols-3 rounded-xl bg-app p-3">
              {[["Pricing from", c.price], ["Team", c.team], ["Funding", c.funding]].map(([k, v]) => <div key={k} className="flex flex-col gap-0.5"><dt className="text-[11px] text-muted">{k}</dt><dd className="text-sm font-semibold">{v ?? "Not found"}</dd></div>)}
            </dl>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-soft">Market overlap {c.overlap}%<Tag>{c.threat}</Tag></div>
              <Bar value={c.overlap} height="h-1.5" color={barColor(c.overlap)} label={`Market overlap with ${c.name}`} />
            </div>
              </>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
