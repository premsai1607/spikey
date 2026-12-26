import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { tracksFor } from "@/lib/tracks";
import type { AgentDetail, AgentList, Competitor } from "@/lib/types";
import { Wizard } from "../../new/wizard";

export const metadata: Metadata = { title: "Edit agent" };

export default async function EditAgent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [agent, competitors, { platforms }] = await Promise.all([api<AgentDetail>(`/agents/${id}`), api<Competitor[]>("/competitors"), api<AgentList>("/agents")]);
  const names = competitors.map((c) => c.name);
  // A competitor that is no longer tracked cannot be saved again.
  const draft = { ...agent, competitors: agent.competitors.filter((c) => names.includes(c)) };
  return (
    <>
      <PageHeader title="Edit agent" sub="Choose what it should track." back={{ href: `/agents/${id}`, label: "Back to agent" }} />
      <Wizard tracks={tracksFor(platforms)} draft={draft} competitors={names} />
    </>
  );
}
