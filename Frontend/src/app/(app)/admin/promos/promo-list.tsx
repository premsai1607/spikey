"use client";

import { useState } from "react";
import { Modal } from "@/components/controls";
import { Button, Card, ErrorText, Field, Tag } from "@/components/ui";
import { offerEnds, offerText } from "@/lib/offer";
import { send } from "@/lib/send";
import type { AdminPromo } from "@/lib/types";
import { useSave } from "../use-save";

const box = "flex items-center gap-2 text-sm text-soft";
const check = "size-[18px] accent-brand-600";
/** The last day in Indian time, in the form a date input needs. */
const lastDay = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "");

export function PromoList({ promos }: { promos: AdminPromo[] }) {
  const [editing, setEditing] = useState<AdminPromo | "new" | null>(null);
  const { busy, error, save } = useSave();
  // Read once: whether a code has ended does not need to change while the page is open.
  const [now] = useState(() => Date.now());
  const remove = (code: string) => confirm(`Delete ${code}? People can no longer use it. Past orders keep it.`) && save(() => send("DELETE", `/admin/promos/${code}`));
  const status = (p: AdminPromo) => (!p.active ? "Off" : p.endsAt && Date.parse(p.endsAt) < now ? "Ended" : p.maxUses !== null && p.used >= p.maxUses ? "Used up" : null);
  return (
    <>
      <div><Button icon="plus" onClick={() => setEditing("new")}>New promo code</Button></div>
      <ErrorText>{error}</ErrorText>
      {!promos.length && <Card className="text-sm text-soft">No promo codes yet.</Card>}
      <div className="grid items-start gap-4 md:grid-cols-2">
        {promos.map((p) => (
          <Card key={p.code} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2"><h2 className="mr-auto text-lg font-bold">{p.code}</h2>{p.featured && <Tag tone="accent">Advertised</Tag>}<Tag tone={status(p) ? "neutral" : "success"}>{status(p) ?? "Active"}</Tag></div>
            <p className="text-sm/[21px] text-soft">{p.label}: {offerText(p)}. {offerEnds(p) || "No end date."} Used {p.used}{p.maxUses === null ? "" : ` of ${p.maxUses}`} times.</p>
            <div className="flex gap-2"><Button variant="outline" icon="pencil" aria-label={`Edit ${p.code}`} onClick={() => setEditing(p)}>Edit</Button><Button variant="outline" disabled={busy} aria-label={`Delete ${p.code}`} onClick={() => remove(p.code)}>Delete</Button></div>
          </Card>
        ))}
      </div>
      <Modal open={editing !== null} onClose={() => setEditing(null)} label="Promo code">
        {editing && <PromoForm promo={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function PromoForm({ promo, onDone }: { promo: AdminPromo | null; onDone: () => void }) {
  const { busy, error, save } = useSave();
  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      code: f.get("code"), label: f.get("label"), percent: Number(f.get("percent")), months: Number(f.get("months")), plans: f.getAll("plans"),
      endsOn: f.get("endsOn") || null, maxUses: f.get("maxUses") ? Number(f.get("maxUses")) : null, active: f.get("active") === "on", featured: f.get("featured") === "on",
    };
    if (await save(() => (promo ? send("PUT", `/admin/promos/${promo.code}`, body) : send("POST", "/admin/promos", body)))) onDone();
  };
  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{promo ? `Edit ${promo.code}` : "New promo code"}</h2>
      {!promo && <Field label="Code" name="code" required minLength={3} maxLength={30} placeholder="DIWALI20" className="uppercase" />}
      <Field label="Name of the offer" name="label" required maxLength={40} defaultValue={promo?.label} placeholder="Diwali offer" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Discount in %" name="percent" type="number" min={1} max={99} step={1} required defaultValue={promo?.percent} />
        <Field label="For how many months" name="months" type="number" min={1} max={36} step={1} required defaultValue={promo?.months ?? 3} />
        <Field label="Last day (leave empty for no end)" name="endsOn" type="date" defaultValue={lastDay(promo?.endsAt ?? null)} />
        <Field label="Most uses (leave empty for no limit)" name="maxUses" type="number" min={1} step={1} defaultValue={promo?.maxUses ?? ""} />
      </div>
      <fieldset className="flex flex-wrap gap-5"><legend className="pb-2 text-xs font-medium text-soft">Plans</legend>{(["pro", "business"] as const).map((id) => <label key={id} className={`${box} capitalize`}><input type="checkbox" name="plans" value={id} defaultChecked={promo ? promo.plans.includes(id) : id === "pro"} className={check} />{id}</label>)}</fieldset>
      <label className={box}><input type="checkbox" name="active" defaultChecked={promo?.active ?? true} className={check} />Active: people can use this code</label>
      <label className={box}><input type="checkbox" name="featured" defaultChecked={promo?.featured} className={check} />Advertise it on the website (replaces the current offer)</label>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy}>{promo ? "Save changes" : "Create code"}</Button>
    </form>
  );
}
