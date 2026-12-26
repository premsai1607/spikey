import { Chips } from "@/components/controls";
import { inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import type { Answers } from "@/lib/types";
import { Actions, Question, Step } from "../step";

export default async function Goals() {
  const saved = await api<Answers>("/business/answers");
  return (
    <Step next="/onboarding/processing" research step={5} name="Goals and challenges" title="What are you trying to achieve?" note="Questions 18 to 23 of 23">
      <Question label="Top goals for the next 12 months" hint="Choose up to 3."><Chips small max={3} name="goals" label="Top goals" options={["Win more customers", "Enter new countries", "Raise prices", "Launch a product", "Raise funding", "Improve retention"]} defaultValue={saved.goals} /></Question>
      <Question label="Biggest challenges right now"><Chips small name="challenges" label="Challenges" options={["Price pressure", "New competitors", "Brand awareness", "Slow sales", "Hiring", "Regulation"]} defaultValue={saved.challenges} /></Question>
      <Question label="Annual revenue range"><Chips small max={1} name="revenue" label="Annual revenue" options={["Under Rs 25L", "Rs 25L to 1Cr", "Rs 1Cr to 10Cr", "Rs 10Cr to 100Cr", "100Cr+"]} defaultValue={saved.revenue} /></Question>
      <Question label="Competitors you already know"><input aria-label="Competitors you already know" placeholder="Names or websites, separated by commas" name="knownCompetitors" defaultValue={saved.knownCompetitors} className={inputClass} /></Question>
      <Question label="What do you want to monitor?"><Chips small name="monitor" label="Monitor" options={["Pricing", "Product launches", "Funding", "Hiring", "Promotions", "News"]} defaultValue={saved.monitor} /></Question>
      <Question label="How often do you want updates?"><Chips small max={1} name="frequency" label="Update frequency" options={["Real-time", "Daily", "Weekly", "Monthly"]} defaultValue={saved.frequency} /></Question>
      <Actions back="/onboarding/market" />
    </Step>
  );
}
