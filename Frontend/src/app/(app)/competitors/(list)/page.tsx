import type { Metadata } from "next";
import { ResearchBanner } from "@/components/research";
import { Button, Empty, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { Competitor, ResearchJob } from "@/lib/types";
import { AddCompetitor } from "./add-competitor";
import { CompetitorList } from "./competitor-list";

export const metadata: Metadata = { title: "Competitors" };

export default async function Competitors() {
  const [competitors, job] = await Promise.all([api<Competitor[]>("/competitors"), api<ResearchJob | null>("/research")]);
  return (
    <>
      <PageHeader title="Competitors" sub={`You are tracking ${competitors.length} ${competitors.length === 1 ? "competitor" : "competitors"}.`}>
        <AddCompetitor />
        <Button href="/competitors/compare" icon="swap">Compare</Button>
      </PageHeader>
      <ResearchBanner job={job} />
      {competitors.length > 0 && <CompetitorList competitors={competitors} />}
      {!competitors.length && job?.status !== "running" && <Empty title="No competitors yet" action={<Button href="/onboarding/website">Find my competitors</Button>}>Tell us about your business and we will find your rivals, or add one yourself.</Empty>}
    </>
  );
}
