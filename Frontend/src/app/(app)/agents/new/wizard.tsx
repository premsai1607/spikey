"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Checkbox, Chips } from "@/components/controls";
import { Icon } from "@/components/icon";
import { Button, Card, CardTitle, ErrorText, Eyebrow, Field, IconTile, Tag } from "@/components/ui";
import { errorText, send } from "@/lib/send";
import type { tracksFor } from "@/lib/tracks";
import type { Agent } from "@/lib/types";

const steps = ["Competitors", "What to track", "Schedule and alerts", "Review"];
type Draft = Pick<Agent, "name" | "tracks" | "competitors"> & { id?: number };

// shortcut: only step 2 is designed in Figma, so Continue saves the agent, which then runs every day at 9:00. Add steps 3 and 4 when designed.
/** Creates an agent, or edits the one that `draft.id` names. */
export function Wizard({ draft, competitors, tracks }: { draft: Draft; competitors: string[]; tracks: ReturnType<typeof tracksFor> }) {
  const router = useRouter();
  const [name, setName] = useState(draft.name);
  const [picked, setPicked] = useState(draft.tracks.filter((id) => tracks.some((t) => t.id === id)));
  const [rivals, setRivals] = useState(draft.competitors);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const agent = { name, tracks: picked, competitors: rivals };
    setBusy(true);
    setError("");
    try {
      const id = draft.id ?? (await send<{ id: number }>("POST", "/agents", agent)).id;
      if (draft.id) await send("PATCH", `/agents/${id}`, agent);
      router.push(`/agents/${id}`);
      router.refresh();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  const toggle = (s: string) => setPicked(picked.includes(s) ? picked.filter((p) => p !== s) : [...picked, s]);
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="flex flex-col gap-[22px] md:p-7">
        <ol className="flex flex-wrap items-center gap-x-2.5 gap-y-3 text-[13px]">
          {steps.map((s, i) => (
            <li key={s} aria-current={i === 1 ? "step" : undefined} className={`flex items-center gap-2 ${i < 2 ? "font-semibold" : "text-muted"}`}>
              {i > 0 && <span aria-hidden className="mr-0.5 hidden h-px w-7 bg-line-strong sm:block" />}
              <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${i === 0 ? "bg-success-600 text-white" : i === 1 ? "bg-brand-600 text-white" : "bg-subtle text-muted"}`}>{i ? i + 1 : <Icon name="check" size={12} />}</span>{s}
            </li>
          ))}
        </ol>
        <h2 className="text-[22px] font-bold tracking-[-0.01em]">What should this agent track?</h2>
        <p className="text-sm text-soft">Pick one or more. You can change this any time.</p>
        <div className="grid gap-x-3 gap-y-[22px] md:grid-cols-2">
          {tracks.map((o) => {
            const on = picked.includes(o.id);
            return (
              <label key={o.name} className={`flex items-center gap-3 rounded-[14px] border p-4 ${on ? "border-brand-600 bg-brand-50" : "border-line hover:border-line-strong"}`}>
                <IconTile name={o.icon} tone={on ? "brand" : "neutral"} />
                <span className="flex flex-1 flex-col gap-0.5 text-sm font-semibold">{o.name}<span className="text-xs font-normal text-soft">{o.text}</span></span>
                <Checkbox checked={on} onChange={() => toggle(o.id)} />
              </label>
            );
          })}
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-between"><Button href="/agents" variant="outline">Back</Button><Button onClick={save} disabled={busy} icon="arrowRight">{draft.id ? "Save changes" : "Continue"}</Button></div>
      </Card>
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-3.5">
          <CardTitle>Agent summary</CardTitle>
          <Field label="Agent name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
          <div className="flex flex-col gap-2 text-xs font-medium text-soft">Competitors<Chips small label="Competitors" options={competitors} defaultValue={rivals} onChange={setRivals} /></div>
          <div className="flex flex-col gap-2 text-xs font-medium text-soft">Tracking<div className="flex flex-wrap gap-1.5" aria-live="polite">{tracks.filter((o) => picked.includes(o.id)).map((o) => <Tag key={o.id} tone="brand">{o.id}</Tag>)}</div></div>
        </Card>
        <section className="flex flex-col gap-2 rounded-2xl border border-brand-100 bg-brand-50 p-6"><Eyebrow>ALERT PREVIEW</Eyebrow><h2 className="text-[15px] font-semibold">Acme cut its Pro plan by 15%</h2><p className="text-[13px]/[19px] text-soft">From Rs 7,650 to Rs 6,500 per month. Detected today at 9:02.</p></section>
      </div>
    </div>
  );
}
