"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/controls";
import { Button, Card, CardTitle, ErrorText, Tag } from "@/components/ui";
import { day, rs } from "@/lib/format";
import { planNames } from "@/lib/offer";
import { errorText, send } from "@/lib/send";
import { subscriptionText } from "@/lib/subscription";
import type { Billing, Catalog, Subscription } from "@/lib/types";

export function Subscriptions({ billing, catalog }: { billing: Billing; catalog: Catalog }) {
  const router = useRouter();
  const [chosen, setChosen] = useState<Subscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nameOf = ({ plan, addOns }: Subscription) => [plan && `${planNames[plan]} plan`, ...addOns.map((id) => catalog.addOns.find((a) => a.id === id)?.name ?? id)].filter(Boolean).join(" + ");
  const until = (s: Subscription) => s.paidUntil ?? billing.subscriptions.find((o) => o.plan && o.paidUntil)?.paidUntil;

  const cancel = async () => {
    setBusy(true);
    setError("");
    try {
      await send("POST", "/billing/cancel", chosen!.plan ? {} : { id: chosen!.id });
      setChosen(null);
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };
  return (
    <Card className="flex flex-col gap-4">
      <CardTitle>Your subscription</CardTitle>
      <ul>
        {billing.subscriptions.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line py-4 first:border-0 first:pt-0 last:pb-0">
            <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">{nameOf(s)}{s.late ? <Tag tone="danger">Payment failed</Tag> : s.renews ? <Tag tone="success">Active</Tag> : <Tag tone="warning">Ending</Tag>}</span>
              <span className="text-[13px] text-soft">{subscriptionText(s)}</span>
            </div>
            <b className="text-sm font-semibold">{rs(s.amount)}/mo</b>
            {s.renews && <Button variant="outline" onClick={() => { setError(""); setChosen(s); }} aria-label={`Cancel ${nameOf(s)}`}>Cancel</Button>}
            {!s.renews && s.plan && billing.canBuy.includes(s.plan) && <Button href={`/checkout?plan=${s.plan}`}>Continue {planNames[s.plan]}</Button>}
          </li>
        ))}
      </ul>
      <Modal open={chosen !== null} onClose={() => setChosen(null)} label="Cancel subscription">
        {chosen && <div className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Cancel {nameOf(chosen)}?</h2>
          <p className="text-sm/[21px] text-soft">You will not be charged again.{until(chosen) && ` You can use what you paid for until ${day(until(chosen)!)}.`}{chosen.plan && " Your add-ons stop with your plan. After that your account moves to Free, and your data is kept."}{chosen.months && " The offer price is for new customers, so you cannot get it again."}</p>
          <ErrorText>{error}</ErrorText>
          <div className="flex flex-wrap gap-3"><Button onClick={() => setChosen(null)}>Keep it</Button><Button variant="outline" disabled={busy} onClick={cancel} className="text-danger-600">{busy ? "Cancelling..." : "Cancel subscription"}</Button></div>
        </div>}
      </Modal>
    </Card>
  );
}
