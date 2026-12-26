"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Tabs } from "@/components/controls";
import { Bar, Button, Card, CardTitle, ErrorText, NumberDot, Sources, Tag } from "@/components/ui";
import { errorText, send } from "@/lib/send";
import type { Insight } from "@/lib/types";

const tabTypes: Record<string, string> = { Opportunities: "Opportunity", Threats: "Threat", "Quick wins": "Quick win" };

export function Insights({ insights: saved }: { insights: Insight[] }) {
  const router = useRouter();
  const [tab, setTab] = useState("All");
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();
  const [insights, setDone] = useOptimistic(saved, (list, { id, done }: { id: number; done: boolean }) => list.map((i) => (i.id === id ? { ...i, done } : i)));
  const completed = insights.filter((i) => i.done).length;
  const open = insights.filter((i) => !i.done);
  const count = (type: string) => insights.filter((i) => i.type === type).length;

  const toggle = ({ id, done }: Insight) => startTransition(async () => {
    setDone({ id, done: !done });
    setError("");
    try {
      await send("PATCH", `/insights/${id}`, { done: !done });
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
  });
  return (
    <>
      <Tabs active={tab} onChange={setTab} items={[{ label: "All", count: insights.length }, ...Object.entries(tabTypes).map(([label, type]) => ({ label, count: count(type) }))]} />
      <ErrorText>{error}</ErrorText>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          {insights.filter((i) => tab === "All" || i.type === tabTypes[tab]).map((i) => {
            const tags = i.type === "Quick win" ? [i.type] : [i.type, `${i.impact} impact`];
            return (
              <article key={i.id} className={`flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 md:p-[22px] ${i.done ? "opacity-60" : ""}`}>
                <div className="flex gap-2">{tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
                <h2 className="text-lg font-semibold tracking-[-0.01em]">{i.title}</h2>
                <p className="max-w-[660px] text-sm/[21px] text-soft">{i.text}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">Based on {i.evidence.map((e) => <Tag key={e}>{e}</Tag>)}</div>
                <Sources urls={i.sources} />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="flex gap-4 text-xs text-muted"><span>Impact <b className="ml-1 font-semibold text-ink">{i.impact}</b></span><span>Effort <b className="ml-1 font-semibold text-ink">{i.effort}</b></span></p>
                  <Button icon="check" aria-pressed={i.done} className="py-2" onClick={() => toggle(i)}>{i.done ? "Done" : "Mark done"}</Button>
                </div>
              </article>
            );
          })}
        </div>
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <Card className="flex flex-col gap-3.5"><CardTitle>Your top priorities</CardTitle><ol className="flex flex-col gap-3.5">{open.slice(0, 3).map(({ id, title }, i) => <li key={id} className="flex items-center gap-3 text-sm font-medium"><NumberDot n={i + 1} />{title}</li>)}</ol></Card>
          <Card className="flex flex-col gap-3"><CardTitle>This month</CardTitle><p className="text-sm text-soft">{completed} of {insights.length} insights completed</p><Bar value={(completed / Math.max(insights.length, 1)) * 100} color="bg-success-600" label="Insights completed" /></Card>
        </div>
      </div>
    </>
  );
}
