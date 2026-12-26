import type { Metadata } from "next";
import Link from "next/link";
import type { IconName } from "@/components/icon";
import { Bar, Button, Card, CardTitle, DarkCard, IconTile, PageHeader, Tag, TextLink, type Tone } from "@/components/ui";
import { api } from "@/lib/api";
import { tracks } from "@/lib/tracks";
import { rs } from "@/lib/format";
import { findAddOn } from "@/lib/offer";
import type { AgentList, Catalog } from "@/lib/types";
import { AgentStatus } from "./agent-status";

export const metadata: Metadata = { title: "AI Agents" };

const templates: [IconName, Tone, string, string, string][] = [
  ["tag", "warning", "Pricing watcher", "Get alerted when rivals change prices or plans.", "Pricing"],
  ["rocket", "brand", "Launch radar", "Track new features, products and releases.", "Launches"],
  ["coin", "success", "Funding tracker", "Follow investments, rounds and acquisitions.", "Funding"],
  ["briefcase", "info", "Hiring watcher", "See where rivals are hiring and growing.", "Hiring"],
];
export default async function Agents() {
  const [{ agents, usage }, catalog] = await Promise.all([api<AgentList>("/agents"), api<Catalog>("/catalog")]);
  const pack = findAddOn(catalog, "agents");
  return (
    <>
      <PageHeader title="AI Agents" sub="Agents read your competitors' websites at 9:00 (IST) and alert you when something changes."><Button href="/agents/new" icon="plus">New agent</Button></PageHeader>
      <CardTitle action={<TextLink href="/agents/new">Browse all</TextLink>}>Start from a template</CardTitle>
      <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {templates.map(([icon, tone, name, text, track]) => (
          <div key={name} className="flex flex-col items-start gap-2.5 rounded-2xl border border-line bg-white p-[18px]">
            <IconTile name={icon} tone={tone} size={19} className="size-[38px]" />
            <h3 className="text-[15px] font-semibold">{name}</h3><p className="text-[13px]/[19px] text-soft">{text}</p>
            <TextLink href={`/agents/new?name=${encodeURIComponent(name)}&track=${track}`}>Use template</TextLink>
          </div>
        ))}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="overflow-x-auto rounded-2xl border border-line bg-white" tabIndex={0} role="region" aria-label="Your agents">
          <table className="w-full min-w-[720px] text-left text-[13px] text-soft">
            <thead className="bg-subtle text-xs text-muted"><tr>{["Agent", "Tracks", "Frequency", "Last alert", "Status"].map((h) => <th key={h} scope="col" className="px-2.5 py-3.5 font-medium first:pl-5">{h}</th>)}</tr></thead>
            <tbody>
              {!agents.length && <tr><td colSpan={5} className="p-5">No agents yet.</td></tr>}
              {agents.map((a) => {
                const { icon, tone } = tracks.find((t) => t.id === a.tracks[0])!;
                const rivals = `${a.competitors.length} competitor${a.competitors.length === 1 ? "" : "s"}`;
                return (
                <tr key={a.id} className="border-t border-line first:border-0">
                  <td className="py-[17px] pl-5 pr-2.5"><div className="flex items-center gap-3"><IconTile name={icon} tone={tone} size={19} className="size-[38px]" /><div className="flex flex-col gap-0.5"><span className="text-sm font-semibold text-ink"><Link href={`/agents/${a.id}`} className="hover:underline">{a.name}</Link></span><span className="text-xs">{a.tracks.join(", ")}  ·  {rivals}</span></div></div></td>
                  <td className="px-2.5"><Tag>{rivals}</Tag></td><td className="px-2.5">{a.frequency}</td><td className="px-2.5">{a.lastAlert ?? "No alerts yet"}{a.active && a.lastError && <span className="block max-w-[220px] py-1 text-xs text-danger-600">{a.lastError}</span>}</td>
                  <td className="px-2.5"><AgentStatus id={a.id} name={a.name} active={a.active} /></td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <Card className="flex flex-col gap-3.5"><CardTitle>Plan usage</CardTitle>{usage.map(({ label, used, max }) => <div key={label} className="flex flex-col gap-1.5"><div className="flex justify-between text-[13px] text-soft">{label}<b className="font-semibold text-ink">{used} of {max ?? "unlimited"}</b></div><Bar value={max ? (used / max) * 100 : 0} label={label} /></div>)}</Card>
          {pack && <DarkCard eyebrow="ADD-ON" title="Need more agents?" action="Add more agents" href="/checkout?addOn=agents">Add {pack.agents} more agents for {rs(pack.price)}/mo.</DarkCard>}
        </div>
      </div>
    </>
  );
}
