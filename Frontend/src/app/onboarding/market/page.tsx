import { Chips } from "@/components/controls";
import { inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import type { Answers } from "@/lib/types";
import { Actions, Question, Step } from "../step";

export default async function Market() {
  const saved = await api<Answers>("/business/answers");
  return (
    <Step next="/onboarding/goals" step={4} name="Your market" title="Where do you want to grow?" note="Questions 12 to 17 of 23">
      <Question label="Primary target country"><input aria-label="Primary target country" name="primaryCountry" defaultValue={saved.primaryCountry ?? "India"} className={inputClass} /></Question>
      <Question label="Other countries you sell to or plan to enter" hint="Pick up to 5. We will track competitors in each.">
        <Chips small max={5} addLabel="Add country" name="otherCountries" label="Other countries" options={["USA", "United Kingdom", "UAE", "Singapore", "Germany", "Australia", "Canada", "Indonesia", "Saudi Arabia"]} defaultValue={saved.otherCountries} />
      </Question>
      <Question label="Which cities or states matter most?"><input name="cities" defaultValue={saved.cities} aria-label="Cities or states" placeholder="e.g. Mumbai, Bengaluru, Dubai" className={inputClass} /></Question>
      <Question label="Your industry"><input aria-label="Your industry" name="industry" placeholder="e.g. Logistics and supply chain" defaultValue={saved.industry} className={inputClass} /></Question>
      <Question label="Business model"><Chips small name="businessModel" label="Business model" options={["B2B", "B2C", "B2B2C", "Marketplace", "SaaS", "Services"]} defaultValue={saved.businessModel} /></Question>
      <Question label="Do you plan to expand internationally?"><Chips small max={1} name="expansion" label="International expansion" options={["Already global", "Within 6 months", "Within a year", "Not yet"]} defaultValue={saved.expansion} /></Question>
      <Actions back="/onboarding/customers" />
    </Step>
  );
}
