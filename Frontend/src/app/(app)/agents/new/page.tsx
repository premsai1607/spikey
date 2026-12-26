import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { tracksFor } from "@/lib/tracks";
import type { AgentList, Competitor } from "@/lib/types";
import { Wizard } from "./wizard";

export const metadata: Metadata = { title: "Create an agent" };

export default async function NewAgent({ searchParams }: { searchParams: Promise<{ name?: string; track?: string }> }) {
  const { name, track } = await searchParams;
  const [rivals, { platforms }] = await Promise.all([api<Competitor[]>("/competitors"), api<AgentList>("/agents")]);
  const competitors = rivals.map((c) => c.name);
  const tracks = tracksFor(platforms);
  const known = tracks.filter((t) => t.id === track).map((t) => t.id);
  return (
    <>
      <PageHeader title="Create an agent" sub="Step 2 of 4: choose what it should track." back={{ href: "/agents", label: "Back to agents" }} />
      <Wizard tracks={tracks} competitors={competitors} draft={{ name: String(name ?? "Pricing watcher"), tracks: known.length ? known : ["Pricing"], competitors: competitors.slice(0, 1) }} />
    </>
  );
}
