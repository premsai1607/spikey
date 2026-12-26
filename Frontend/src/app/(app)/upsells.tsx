"use client";

import { useRouter } from "next/navigation";
import { Modal } from "@/components/controls";
import { Icon } from "@/components/icon";
import { Button, Tag } from "@/components/ui";
import { rs } from "@/lib/format";
import { findAddOn, planLines, planNames } from "@/lib/offer";
import type { Catalog } from "@/lib/types";

// Both only link to the checkout: Razorpay's window cannot open on top of a <dialog>.
type Props = { catalog: Catalog; open: boolean };

/** Figma 23b: an add-on offered right after payment. */
export function AgentsOffer({ catalog, plan, open }: Props & { plan: "pro" | "business" }) {
  const pack = findAddOn(catalog, "agents");
  const router = useRouter();
  const done = (path: string) => { router.push(path); router.refresh(); };
  return (
    <Modal open={open} onClose={() => done("/agents")} label="Payment successful">
      <div className="flex flex-col items-center gap-[18px] text-center">
        <p role="status" className="flex items-center gap-2.5 rounded-full bg-success-100 px-4 py-2.5 text-sm font-semibold text-success-600"><Icon name="check" />Payment successful. Welcome to {planNames[plan]}!</p>
        {!pack && <Button onClick={() => done("/agents")}>Continue</Button>}
        {pack && <div className="flex w-full flex-col items-center gap-3.5 rounded-3xl bg-ink p-7 text-white">
          <h2 className="text-[26px]/8 font-bold tracking-[-0.01em]">Add {pack.agents} more AI agents</h2>
          <p className="flex items-center gap-2.5 text-[32px] font-bold text-accent">{rs(pack.price)}/mo</p>
          <Button variant="block" onClick={() => done("/checkout?addOn=agents")} className="rounded-xl py-[15px] text-[15px]">Add them</Button>
          <button type="button" onClick={() => done("/agents")} className="text-xs text-white/70 hover:text-white">No thanks</button>
        </div>}
      </div>
    </Modal>
  );
}

/** Figma 23c: plan upgrade. */
export function BusinessUpgrade({ catalog, tracked, current, open, onClose }: Props & { onClose: () => void; tracked: number; current: "free" | "pro" }) {
  const [from, business] = [current, "business"].map((id) => catalog.plans.find((p) => p.id === id)!);
  const limit = from.competitors;
  return (
    <Modal open={open} onClose={onClose} label="Upgrade to Business">
      <div className="flex flex-col gap-[18px]">
        {limit !== null && tracked >= limit * 0.8 && <div className="flex flex-col gap-2 rounded-2xl bg-danger-100 p-[18px]"><h2 className="flex items-center gap-2 text-sm font-semibold text-danger-600"><Icon name="alert" />You have used {tracked} of {limit} competitor slots</h2><p className="text-[13px] text-soft">You need more slots to track another competitor.</p></div>}
        <div className="grid items-start gap-2 sm:grid-cols-2">
          {[from, business].map((p) => {
            const best = p.id === "business";
            return (
              <div key={p.id} className={`flex flex-col items-start gap-2 rounded-2xl p-3.5 ${best ? "bg-ink text-white" : "border border-line bg-white"}`}>
                <Tag tone={best ? "accent" : "neutral"}>{best ? "Upgrade" : "Your plan"}</Tag><h3 className="text-[13px] font-semibold">{planNames[p.id]}</h3>
                <p className={`text-xl font-bold ${best ? "text-accent" : ""}`}>{rs(p.price)}/mo</p>
                <ul className="flex flex-col gap-2 text-[11px]">{planLines(p).map((t) => <li key={t} className="flex items-center gap-1.5"><Icon name="check" size={12} className="text-icon-gold" />{t}</li>)}</ul>
              </div>
            );
          })}
        </div>
        <Button variant="block" href="/checkout?plan=business" className="rounded-xl py-[15px] text-[15px]">Upgrade to Business</Button>
        {current === "pro" && <p className="text-center text-xs text-soft">Business starts today and replaces Pro. The unused days of Pro are not paid back.</p>}
      </div>
    </Modal>
  );
}
