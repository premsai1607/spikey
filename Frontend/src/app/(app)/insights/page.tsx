import type { Metadata } from "next";
import { ResearchBanner, ResearchButton } from "@/components/research";
import { Button, Empty, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { Insight, ResearchJob } from "@/lib/types";
import { Insights } from "./insights";

export const metadata: Metadata = { title: "AI Insights" };

export default async function Page() {
  const [insights, job] = await Promise.all([api<Insight[]>("/insights"), api<ResearchJob | null>("/research")]);
  return (
    <>
      <PageHeader title="AI Insights" sub="Personalised recommendations based on your profile and competitor research."><ResearchButton request={{ kind: "insights" }} busyLabel="Thinking..." icon="sparkle">Generate new insights</ResearchButton></PageHeader>
      <ResearchBanner job={job} />
      {insights.length > 0 && <Insights insights={insights} />}
      {!insights.length && job?.status !== "running" && <Empty title="No insights yet" action={<Button href="/onboarding/website">Set up my business</Button>}>Recommendations appear here once we know your business and at least one competitor.</Empty>}
    </>
  );
}
