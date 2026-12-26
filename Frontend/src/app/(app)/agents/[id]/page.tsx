import type { Metadata } from "next";
import { Button, Card, CardTitle, DarkCard, ErrorText, PageHeader, Stat, Tag, TextLink } from "@/components/ui";
import { RemoveButton } from "@/components/remove-button";
import { api } from "@/lib/api";
import type { AgentDetail as Data } from "@/lib/types";
import { ExportCsv } from "./export-csv";
import { PauseButton } from "./pause-button";

export const metadata: Metadata = { title: "AI agent" };

/** Fits [day, price] points into the 742 x 190 chart. */
function chartLine(points: [number, number][]) {
  const prices = points.map(([, price]) => price);
  const [min, max] = [Math.min(...prices), Math.max(...prices)];
  return points.map(([day, price]) => [(day / 30) * 742, max === min ? 80 : 42 + ((max - price) / (max - min)) * 76]);
}

export default async function AgentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { name, tracks, competitors, frequency, active, lastError, checks, lastCheck, nextCheck, history, chart, take } = await api<Data>(`/agents/${id}`);
  const schedule = `${frequency} at 9:00 (IST)`;
  const line = chart ? chartLine(chart.points) : [];
  const path = `M${line.map((point) => point.join(" ")).join("L")}`;
  // The dot marks where the latest price starts.
  const [dotX, dotY] = line.at(-2) ?? [0, 0];
  const config = [["Tracks", tracks.join(", ")], ["Competitors", competitors.join(", ")], ["Frequency", schedule]];
  return (
    <>
      <PageHeader title={name} sub={active ? `Runs ${frequency.toLowerCase()} at 9:00 (IST)` : "Paused"} back={{ href: "/agents", label: "Back to agents" }}>
        <RemoveButton path={`/agents/${id}`} next="/agents" question={`Delete ${name}? Its alert history will be deleted too.`}>Delete</RemoveButton>
        <PauseButton id={id} active={active} /><Button href={`/agents/${id}/edit`} icon="pencil">Edit agent</Button>
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4"><Stat label="Checks done" value={String(checks)} /><Stat label="Alerts sent" value={String(history.length)} /><Stat label="Last check" value={lastCheck} /><Stat label="Next check" value={active ? nextCheck : "Paused"} /></div>
      <ErrorText>{active && lastError ? lastError : undefined}</ErrorText>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {chart && <Card className="flex flex-col gap-3">
            <CardTitle action={<Tag tone="warning">{chart.change}</Tag>}>{chart.title}</CardTitle>
            <svg viewBox="0 0 742 190" role="img" aria-label={`${chart.title}: from ${chart.points[0][1]} to ${chart.points.at(-1)![1]}`} className="w-full">
              {[20, 70, 120, 170].map((y) => <path key={y} d={`M0 ${y}H742`} className="stroke-line" />)}
              <path d={`${path}V170H0Z`} className="fill-icon-active/10" />
              <path d={path} fill="none" strokeWidth="3" strokeLinejoin="round" className="stroke-icon-gold" />
              <circle cx={dotX} cy={dotY} r="6" strokeWidth="2" className="fill-icon-gold stroke-white" />
            </svg>
            <div className="flex justify-between text-[11px] text-muted">{chart.axis.map((t) => <span key={t}>{t}</span>)}</div>
          </Card>}
          <Card>
            <div className="pb-2.5"><CardTitle action={history.length > 0 && <ExportCsv alerts={history} />}>Alert history</CardTitle></div>
            {history.length ? <ul>{history.map(({ tag, text, when, detail, source }, i) => <li key={i} className="flex items-center gap-3 border-t border-line py-3.5 text-sm font-medium"><Tag>{tag}</Tag><span className="flex min-w-0 flex-1 flex-col gap-0.5">{text}{detail && <span className="text-[13px] font-normal text-soft">{detail}</span>}{source && <a href={source} target="_blank" rel="noreferrer nofollow" className="self-start text-xs text-brand-600 hover:underline">See the page</a>}</span><span className="shrink-0 text-xs font-normal text-muted">{when}</span></li>)}</ul> : <p className="text-sm text-soft">No alerts yet. The first check records what is on the websites now. After that you hear about every change.</p>}
          </Card>
        </div>
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-1">
          <Card className="flex flex-col gap-3.5"><CardTitle action={<TextLink href={`/agents/${id}/edit`}>Edit</TextLink>}>Configuration</CardTitle><dl className="flex flex-col gap-3.5 text-[13px]">{config.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="shrink-0 text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl></Card>
          {take && <DarkCard eyebrow="AI TAKE" title={take.title}>{take.text}</DarkCard>}
        </div>
      </div>
    </>
  );
}
