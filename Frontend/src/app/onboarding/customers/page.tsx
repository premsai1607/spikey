import { Chips } from "@/components/controls";
import { Icon } from "@/components/icon";
import { api } from "@/lib/api";
import type { Answers } from "@/lib/types";
import { Actions, field, Question, Step } from "../step";

export default async function Customers() {
  const saved = await api<Answers>("/business/answers");
  return (
    <Step next="/onboarding/market" step={3} name="Your customers" title="Who do you sell to?" note="Questions 8 to 11 of 23">
      <Question label="Describe your ideal customer"><textarea name="idealCustomer" defaultValue={saved.idealCustomer} maxLength={2000} aria-label="Describe your ideal customer" rows={3} placeholder="e.g. Operations managers at mid-sized logistics companies in India" className={`${field} block`} /></Question>
      <Question label="How big are your typical customers?"><Chips name="customerSizes" label="Customer size" options={["Solo", "2 to 10", "11 to 50", "51 to 200", "200+"]} defaultValue={saved.customerSizes} /></Question>
      <Question label="Which regions do you sell to?"><Chips name="regions" label="Regions" options={["India", "USA", "Europe", "Middle East", "Southeast Asia"]} defaultValue={saved.regions} /></Question>
      <Question label="How do customers usually find you?">
        <details className="group rounded-xl border border-line-strong bg-white">
          <summary className="flex list-none items-center justify-between px-4 py-3.5 text-[15px]/[22px] text-muted">Select one or more channels<Icon name="chevronDown" size={18} className="text-icon-muted transition-transform group-open:rotate-180" /></summary>
          <div className="px-4 pb-4"><Chips name="channels" defaultValue={saved.channels} small label="Channels" options={["Search", "Social media", "Referrals", "Events", "Ads", "Partners"]} /></div>
        </details>
      </Question>
      <Actions back="/onboarding/business" />
    </Step>
  );
}
