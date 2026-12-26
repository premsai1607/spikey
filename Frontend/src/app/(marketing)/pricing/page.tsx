import type { Metadata } from "next";
import { Suspense } from "react";
import { publicCatalog } from "@/lib/catalog";
import { rs } from "@/lib/format";
import { offerEnds, offerText } from "@/lib/offer";
import { Glow, Heading, Plans, wrap } from "../sections";

export const metadata: Metadata = { title: "Pricing" };

// The last two answers are not written in the Figma file, so they show as plain questions.
const faqs: [string, string?][] = [
  ["Can I cancel any time?", "Yes. Cancel under Plans and billing. You are not charged again and keep what you paid for until the end of the month you paid."],
  ["What counts as an AI agent?"],
  ["Do you offer annual plans?"],
];

async function Title() {
  const promo = (await publicCatalog())?.promo;
  return promo
    ? <Heading h1 pill="Pricing" title={`Pick a plan, save ${promo.percent}%`} sub={`${offerEnds(promo)} Use code ${promo.code} at checkout.`} />
    : plainTitle;
}
const plainTitle = <Heading h1 pill="Pricing" title="Pick the plan that fits" sub="Start free and upgrade when you need more." />;

async function AddOns() {
  const addOns = (await publicCatalog())?.addOns.filter((a) => !a.once) ?? [];
  if (!addOns.length) return null;
  return (
    <section className={`${wrap} flex flex-col gap-9 py-6`}>
      <Heading title="Boost any plan" />
      <div className="grid gap-5 lg:grid-cols-3">
        {addOns.map(({ id, name, note, price }) => (
          <div key={id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-white p-6">
            <div className="flex flex-col gap-[3px]"><h3 className="text-[17px] font-semibold">{name}</h3><p className="text-sm text-soft">{note}</p></div>
            <span className="shrink-0 text-[17px] font-bold text-brand-600">{rs(price)}/mo</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Faq({ q, a }: { q: string; a?: string }) {
  return <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[22px]"><h3 className="text-base font-semibold">{q}</h3>{a && <p className="text-[15px]/[22px] text-soft">{a}</p>}</div>;
}

async function OfferFaq() {
  const promo = (await publicCatalog())?.promo;
  return promo && <Faq q={`How does the ${promo.code} offer work?`} a={`Enter ${promo.code} at checkout for ${offerText(promo)}. It is for new customers. After that your plan stops by itself, unless you choose to continue at the normal price. ${offerEnds(promo)}`} />;
}

export default function Pricing() {
  return (
    <>
      <Glow className="right-[-80px] top-[100px] h-[420px] w-[520px]" />
      <section className={`${wrap} flex flex-col gap-9 pt-14 pb-14`}>
        <Suspense fallback={plainTitle}><Title /></Suspense>
        <Plans />
      </section>
      <Suspense><AddOns /></Suspense>
      <section className={`${wrap} flex flex-col gap-9 py-[72px]`}>
        <Heading title="Frequently asked questions" />
        <div className="mx-auto flex w-full max-w-[820px] flex-col gap-3">
          <Suspense><OfferFaq /></Suspense>
          {faqs.map(([q, a]) => <Faq key={q} q={q} a={a} />)}
        </div>
      </section>
    </>
  );
}
