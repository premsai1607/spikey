import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Button, Card, CardTitle, DarkCard, ListItem, PageHeader, Sources, Stat } from "@/components/ui";
import { ResearchButton } from "@/components/research";
import { RemoveButton } from "@/components/remove-button";
import { api } from "@/lib/api";
import { SocialAccounts } from "./social-accounts";
import { day } from "@/lib/format";
import type { CompetitorDetail as Data } from "@/lib/types";

export const metadata: Metadata = { title: "Competitor" };

const none = <span className="text-sm text-muted">Nothing found on their website.</span>;
const eventColor: Record<string, string> = { Pricing: "bg-warning-600", Product: "bg-info-600", Hiring: "bg-brand-600", Funding: "bg-success-600" };

export default async function CompetitorDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { name, site, type, detail: d, ...c } = await api<Data>(`/competitors/${encodeURIComponent(decodeURIComponent(slug))}`);
  const stats = d?.stats ?? [{ label: "Pricing from", value: c.price ?? "Not found", note: "" }, { label: "Team size", value: c.team ?? "Not found", note: "" }, { label: "Funding", value: c.funding ?? "Not found", note: "" }, { label: "Market overlap", value: `${c.overlap}%`, note: c.threat ?? "" }];
  return (
    <>
      <PageHeader title={name} sub={[site, `${type} competitor`, c.researchedAt && `Researched ${day(c.researchedAt)}`].filter(Boolean).join("  ·  ")} back={{ href: "/competitors", label: "Back to competitors" }}>
        <RemoveButton path={`/competitors/${slug}`} next="/competitors" question={`Stop tracking ${name}? Its research will be deleted.`}>Stop tracking</RemoveButton>
        <ResearchButton request={{ kind: "competitor", slug: decodeURIComponent(slug) }} busyLabel="Reading their website..." variant="outline" icon="refresh">{d ? "Refresh" : "Research now"}</ResearchButton>
        <Button href="/competitors/compare" variant="outline" icon="swap">Compare</Button>
        <Button href="/agents/new" icon="bot">Track with AI agent</Button>
      </PageHeader>
      {c.overlap !== null && <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">{stats.map((stat) => <Stat key={stat.label} {...stat} />)}</div>}
      {!d && <Card className="text-sm text-soft">{c.summary ?? "Added by you."} There is no detailed research on {name} yet.</Card>}
      {d && <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold text-brand-600"><Icon name="sparkle" size={18} className="text-icon-active" />AI summary</h2>
            <p className="max-w-[680px] text-[15px]/[23px]">{d.aiSummary}</p>
            <Sources urls={c.sources} />
          </section>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="flex flex-col gap-3"><CardTitle>Strengths</CardTitle>{!d.strengths.length && none}<ul className="flex flex-col gap-3">{d.strengths.map((t) => <ListItem key={t} icon="check" color="text-success-600">{t}</ListItem>)}</ul></Card>
            <Card className="flex flex-col gap-3"><CardTitle>Weaknesses</CardTitle>{!d.weaknesses.length && none}<ul className="flex flex-col gap-3">{d.weaknesses.map((t) => <ListItem key={t} icon="x" color="text-[#f04438]">{t}</ListItem>)}</ul></Card>
          </div>
          <Card className="flex flex-col gap-2.5">
            <CardTitle>Pricing plans</CardTitle>
            {!d.plans.length && <span className="text-sm text-muted">No prices on the pages we read.</span>}
            {d.plans.map(({ name, note, price }) => (
              <div key={name} className="flex items-center justify-between gap-3 rounded-xl bg-app p-3.5 text-sm font-semibold"><div className="flex flex-col gap-0.5"><h3>{name}</h3><p className="text-[13px] font-normal text-soft">{note}</p></div><span className="shrink-0">{price}</span></div>
            ))}
          </Card>
        </div>
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <DarkCard eyebrow="AI RECOMMENDATION" title={d.recommendation.title} action="View full insight" href="/insights">{d.recommendation.text}</DarkCard>
          <Card className="flex flex-col gap-3.5">
            <CardTitle>Recent activity</CardTitle>
            {!d.activity.length && none}
            <ul className="flex flex-col gap-3.5">{d.activity.map(({ text, when, kind }) => <li key={text} className="flex gap-3"><span className={`mt-1 size-2.5 shrink-0 rounded-full ${eventColor[kind] ?? "bg-brand-600"}`} /><div className="flex flex-col gap-0.5 text-sm font-medium">{text}<span className="text-xs font-normal text-muted">{when}</span></div></li>)}</ul>
          </Card>
        </div>
      </div>}
      {c.accounts.length > 0 && <SocialAccounts slug={slug} accounts={c.accounts} />}
    </>
  );
}
