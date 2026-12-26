"use client";

import { Button, Card, CardTitle, ErrorText, Field, inputClass } from "@/components/ui";
import { planNames } from "@/lib/offer";
import { send } from "@/lib/send";
import type { AdminAddOn, AdminPlan } from "@/lib/types";
import { useSave } from "../use-save";

const label = "flex flex-col gap-1.5 text-xs font-medium text-soft";

function EditForm({ title, read, path, children }: { title: string; read: (form: FormData) => object; path: string; children: React.ReactNode }) {
  const { busy, saved, error, save, changed } = useSave();
  const submit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = read(new FormData(e.currentTarget));
    save(() => send("PUT", path, body));
  };
  return (
    <Card>
      <form method="post" onSubmit={submit} onChange={changed} className="flex flex-col gap-4">
        <CardTitle>{title}</CardTitle>
        {children}
        <ErrorText>{error}</ErrorText>
        <div className="flex items-center gap-3"><Button type="submit" disabled={busy}>Save</Button>{saved && <span role="status" className="text-sm font-medium text-success-600">Saved</span>}</div>
      </form>
    </Card>
  );
}

export function PlanForm({ plan }: { plan: AdminPlan }) {
  const read = (f: FormData) => ({
    price: Number(f.get("price") ?? 0),
    competitors: f.get("competitors") === "" ? null : Number(f.get("competitors")),
    agents: Number(f.get("agents")),
    dailyCalls: Number(f.get("dailyCalls")),
    features: String(f.get("features")).split("\n").map((t) => t.trim()).filter(Boolean),
  });
  return (
    <EditForm title={planNames[plan.id]} read={read} path={`/admin/plans/${plan.id}`}>
      {plan.id !== "free" && <Field label="Price a month, in rupees" name="price" type="number" min={0} step={1} required defaultValue={plan.price} />}
      <Field label="Competitors (leave empty for unlimited)" name="competitors" type="number" min={1} step={1} defaultValue={plan.competitors ?? ""} />
      <Field label="AI agents" name="agents" type="number" min={0} step={1} required defaultValue={plan.agents} />
      <Field label="AI requests in 24 hours" name="dailyCalls" type="number" min={1} step={1} required defaultValue={plan.dailyCalls} />
      <label className={label}>Other lines on the price list, one per line<textarea name="features" rows={4} defaultValue={plan.features.join("\n")} className={`${inputClass} font-normal`} /></label>
    </EditForm>
  );
}

export function AddOnForm({ addOn }: { addOn: AdminAddOn }) {
  const read = (f: FormData) => ({ name: f.get("name"), note: f.get("note"), price: Number(f.get("price")), agents: Number(f.get("agents") ?? 0), active: f.get("active") === "on" });
  return (
    <EditForm title={addOn.name} read={read} path={`/admin/add-ons/${addOn.id}`}>
      <Field label="Name" name="name" required maxLength={80} defaultValue={addOn.name} />
      <Field label="Description" name="note" required maxLength={200} defaultValue={addOn.note} />
      <Field label={addOn.once ? "Price, paid once, in rupees" : "Price a month, in rupees"} name="price" type="number" min={0} step={1} required defaultValue={addOn.price} />
      {addOn.id === "agents" && <Field label="Extra AI agents it gives" name="agents" type="number" min={0} step={1} required defaultValue={addOn.agents} />}
      <label className="flex items-center gap-2 text-sm text-soft"><input type="checkbox" name="active" defaultChecked={addOn.active} className="size-[18px] accent-brand-600" />On sale</label>
    </EditForm>
  );
}
