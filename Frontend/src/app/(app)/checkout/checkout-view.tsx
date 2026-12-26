"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Checkbox } from "@/components/controls";
import { Icon } from "@/components/icon";
import { Button, Card, ErrorText, inputClass, PageHeader, Tag } from "@/components/ui";
import { day, rs } from "@/lib/format";
import { planNames } from "@/lib/offer";
import { openCheckout, type Checkout } from "@/lib/razorpay";
import { errorText, send } from "@/lib/send";
import type { Catalog, Quote } from "@/lib/types";
import { AgentsOffer } from "../upsells";
import { quotePath, type Order } from "./quote-path";

const row = "flex items-center justify-between text-sm";

/** The API works out every total. This page only shows the quote it gets back. */
export function CheckoutView({ catalog, initial, initialOrder }: { catalog: Catalog; initial: Quote; initialOrder: Order }) {
  const router = useRouter();
  const [quote, setQuote] = useState(initial);
  const [addOns, setAddOns] = useState(initialOrder.addOns);
  const [code, setCode] = useState(initialOrder.code);
  const [applied, setApplied] = useState(initialOrder.code);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [paid, setPaid] = useState(false);
  const latest = useRef(0);
  const months = quote.promo?.months === 1 ? "1 month" : `${quote.promo?.months} months`;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const { plan } = initialOrder;
  const { options, promo, discount, today, monthly, startsAt } = quote;

  const update = async (next: Order) => {
    const request = ++latest.current;
    setAddOns(next.addOns);
    setApplied(next.code);
    setQuoting(true);
    setQuoteError("");
    try {
      const result = await send<Quote>("GET", quotePath(next));
      // Ignore replies that arrive after a newer change.
      if (request === latest.current) setQuote(result);
    } catch (err) {
      if (request !== latest.current) return;
      // Go back to the order the shown total belongs to.
      setAddOns(addOns);
      setApplied(applied);
      setQuoteError(errorText(err));
    }
    if (request === latest.current) setQuoting(false);
  };
  const toggle = (id: string) => update({ plan, addOns: addOns.includes(id) ? addOns.filter((a) => a !== id) : [...addOns, id], code: applied });
  const pay = async () => {
    setBusy(true);
    setError("");
    let taken = false;
    try {
      const { checkout } = await send<{ checkout: Checkout | null }>("POST", "/billing/orders", { plan, addOns, code: promo ? applied : "", expected: today });
      if (checkout) {
        const result = await openCheckout(checkout);
        if (!result) return setBusy(false);
        taken = true;
        const { active } = await send<{ active: boolean }>("POST", "/billing/confirm", { paymentId: result.razorpay_payment_id, subscriptionId: result.razorpay_subscription_id, signature: result.razorpay_signature });
        if (!active && !startsAt) return setWaiting(true);
      }
      // The follow-up offer sells the agents pack, so skip it for people who have or just bought that.
      if (plan && !startsAt && options.some((o) => o.id === "agents") && !addOns.includes("agents")) return setPaid(true);
      router.push(startsAt || !addOns.includes("agents") ? "/billing" : "/agents");
      router.refresh();
    } catch (err) {
      // Never invite someone to pay twice.
      if (taken) setWaiting(true);
      else { setError(errorText(err)); setBusy(false); }
    }
  };

  if (waiting) return (
    <>
      <PageHeader title="Payment received" sub="Your plan changes as soon as Razorpay confirms it." back={{ href: "/billing", label: "Back to plans" }} />
      <Card className="flex flex-col items-start gap-3"><p role="status" className="text-sm/[21px] text-soft">This usually takes a few minutes. You do not have to pay again. You can keep using Spikey meanwhile.</p><Button onClick={() => { router.push("/billing"); router.refresh(); }}>See my plan</Button></Card>
    </>
  );

  // Razorpay's window collects the card or UPI details itself. Never add such fields to this page.
  return (
    <>
      <PageHeader title="Checkout" sub={!plan ? "Add to your plan" : startsAt ? `Continue with ${planNames[plan]}` : `Upgrade to ${planNames[plan]}`} back={{ href: "/billing", label: "Back to plans" }} />
      <form method="post" onSubmit={(e) => { e.preventDefault(); pay(); }} className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Payment</h2>
            <p className="rounded-[10px] bg-info-100 p-3 text-sm text-info-600">{quote.testMode ? "Test mode: nobody is charged. Your plan changes as soon as you place the order." : quote.canPay ? "Pay by card or UPI in Razorpay's secure window. Spikey never sees your card details." : "Online payment is not available yet. You will not be charged."}</p>
          </Card>
          {options.length > 0 && <Card className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">{plan ? "Boost your plan" : "Add-ons"}</h2>
            {options.map((a) => {
              const on = addOns.includes(a.id);
              return (
                <label key={a.id} className={`flex items-center gap-3 rounded-xl border p-3.5 text-sm font-semibold ${on ? "border-brand-600 bg-brand-50" : "border-line"}`}>
                  <Checkbox checked={on} onChange={() => toggle(a.id)} />
                  <span className="flex flex-1 flex-col gap-0.5">{a.name}<span className="text-xs font-normal text-soft">{a.note}</span></span>
                  <span className={on ? "text-brand-600" : ""}>+ {rs(a.price)}/mo</span>
                </label>
              );
            })}
          </Card>}
        </div>
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Order summary</h2>
            {plan && <p className={row}><span className="text-soft">{planNames[plan]} plan (monthly)</span><b className="font-medium">{rs(quote.planPrice)}</b></p>}
            {options.filter((a) => addOns.includes(a.id)).map((a) => <p key={a.id} className={row}><span className="text-soft">{a.name}</span><b className="font-medium">{rs(a.price)}</b></p>)}
            {plan && <div className="flex gap-2"><input aria-label="Promo code" value={code} onChange={(e) => setCode(e.target.value)} className={`${inputClass} font-medium`} /><Button variant="outline" onClick={() => update({ plan, addOns, code })}>Apply</Button></div>}
            {applied && !promo && <p role="status" className="text-xs font-medium text-danger-600">This code is not valid for this order.</p>}
            {promo && (
              <>
                <p role="status" className="flex items-center gap-2 rounded-[10px] bg-success-100 px-3 py-2.5 text-xs font-semibold text-success-600"><Icon name="check" size={14} />{promo.code} applied: {promo.percent}% off {planNames[plan!]} for {months}</p>
                <p className={`${row} text-success-600`}>{promo.label} discount<span>- {rs(discount)}</span></p>
              </>
            )}
            <p className="flex items-center justify-between border-t border-line pt-3 text-[15px] font-semibold">{startsAt ? `Due on ${day(startsAt)}` : "Due today"}<span className="text-[26px] font-bold tracking-[-0.01em]">{rs(today)}</span></p>
            <ErrorText>{quoteError || error}</ErrorText>
            <Button type="submit" icon="lock" disabled={busy || quoting || !quote.canPay || (!plan && !addOns.length)} className="py-3.5">{busy ? "One moment..." : startsAt ? "Approve payments" : `Pay ${rs(today)}`}</Button>
            <p className="text-xs/[17px] text-muted">{startsAt ? `Nothing is due today, because your plan is paid until ${day(startsAt)}. To check your card, Razorpay may take a small amount and give it back. ` : ""}{promo ? `You pay ${rs(today)} a month for ${months}. Then it stops by itself, unless you choose to continue at ${rs(monthly)}/mo.` : "Billed every month until you cancel."} Cancel any time and keep what you paid for.{plan === "business" && !startsAt ? " If you are on Pro, Business replaces it today and unused days are not paid back." : ""} See the <Link href="/terms" target="_blank" className="underline hover:no-underline">terms</Link>.</p>
          </Card>
          {promo && <section className="flex flex-col items-start gap-1.5 rounded-2xl border border-brand-100 bg-brand-50 p-6"><Tag tone="accent">YOU SAVE</Tag><h2 className="text-lg font-bold">{rs(discount * promo.months)} over {months}</h2><p className="text-[13px] text-soft">with code {promo.code}.</p></section>}
        </div>
      </form>
      {plan && <AgentsOffer catalog={catalog} plan={plan} open={paid} />}
    </>
  );
}
