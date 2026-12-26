import { Chips } from "@/components/controls";
import { inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import type { Answers } from "@/lib/types";
import { Actions, field, Question, Step } from "../step";

export default async function Business() {
  const saved = await api<Answers>("/business/answers");
  return (
    <Step next="/onboarding/customers" step={2} name="Your business" title="What does your business do?" note="Questions 2 to 7 of 23">
      <Question label="Company name"><input name="company" defaultValue={saved.company} maxLength={200} autoComplete="organization" aria-label="Company name" className={inputClass} /></Question>
      <Question label="What do you sell?"><textarea name="sells" defaultValue={saved.sells} maxLength={2000} rows={3} aria-label="What do you sell?" placeholder="e.g. Route planning software for delivery teams" className={`${field} block`} /></Question>
      <Question label="What do customers usually pay?"><input name="price" defaultValue={saved.price} aria-label="What do customers usually pay?" placeholder="e.g. Rs 8,000 a month" className={inputClass} /></Question>
      <Question label="Why do customers choose you over others?"><textarea name="different" defaultValue={saved.different} maxLength={2000} rows={2} aria-label="Why do customers choose you over others?" placeholder="e.g. We set everything up in 2 weeks" className={`${field} block`} /></Question>
      <Question label="How big is your team?"><Chips small max={1} name="teamSize" label="Team size" options={["Just me", "2 to 10", "11 to 50", "51 to 200", "200+"]} defaultValue={saved.teamSize} /></Question>
      <Question label="How long have you been in business?"><Chips small max={1} name="yearsInBusiness" label="Years in business" options={["Not launched yet", "Under 1 year", "1 to 3 years", "3 to 10 years", "Over 10 years"]} defaultValue={saved.yearsInBusiness} /></Question>
      <Actions back="/onboarding/website" />
    </Step>
  );
}
