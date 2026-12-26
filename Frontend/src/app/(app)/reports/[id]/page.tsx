import type { Metadata } from "next";
import { Card, NumberDot, PageHeader, Tag } from "@/components/ui";
import { api } from "@/lib/api";
import type { ReportDetail } from "@/lib/types";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Report" };

const sections = [["summary", "Executive summary"], ["activity", "Competitor activity"], ["changes", "Top changes"], ["actions", "Recommended actions"]];
const h2 = "text-lg font-semibold tracking-[-0.005em]";

const barColor = (events: number) => (events > 6 ? "bg-brand-600" : events > 3 ? "bg-chart" : "bg-accent");

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { title, meta, content } = await api<ReportDetail>(`/reports/${(await params).id}`);
  const back = { href: "/reports", label: "Back to reports" };
  if (!content) return <><PageHeader title={title} sub={meta} back={back} /><Card className="text-sm text-soft">The full text of this report is not available.</Card></>;
  const { kpis, summary, activity, changes, actions } = content;
  const contents = sections.filter(([id]) => (id === "activity" || id === "changes" ? changes.length : id === "actions" ? actions.length : true));
  return (
    <>
      <PageHeader title={title} sub={meta} back={back}><PrintButton /></PageHeader>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_230px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{kpis.map(({ label: k, value: v }) => <div key={k} className="flex flex-col gap-1 rounded-[14px] border border-line bg-white p-4"><span className="text-xs text-muted">{k}</span><b className="text-2xl tracking-[-0.01em]">{v}</b></div>)}</div>
          <Card id="summary" className="flex scroll-mt-6 flex-col gap-2.5"><h2 className={h2}>Executive summary</h2><p className="max-w-[700px] text-[15px]/[22px] text-soft">{summary}</p></Card>
          {activity.length > 0 && <Card id="activity" className="flex scroll-mt-6 flex-col gap-3">
            <h2 className={h2}>Competitor activity this week</h2>
            {activity.map(({ name, events: n }) => (
              <div key={name} className="flex items-center gap-3 text-[13px] text-soft"><span className="w-[110px] shrink-0">{name}</span><div className="flex-1"><div aria-hidden className="h-3.5 max-w-[520px] overflow-hidden rounded-full bg-subtle"><div className={`h-full rounded-full ${barColor(n)}`} style={{ width: `${Math.min(n * 10, 100)}%` }} /></div></div><span className="w-[60px] text-xs font-semibold text-ink">{n} {n === 1 ? "event" : "events"}</span></div>
            ))}
          </Card>}
          {changes.length > 0 && <Card id="changes" className="scroll-mt-6"><h2 className={`${h2} pb-1`}>Top changes</h2><ul>{changes.map(({ tag, text, detail, source }, i) => <li key={i} className="flex items-start gap-3 border-t border-line py-3.5 text-sm font-medium"><Tag>{tag}</Tag><div className="flex min-w-0 flex-col gap-0.5">{text}{detail && <span className="text-[13px] font-normal text-soft">{detail}</span>}{source && <a href={source} target="_blank" rel="noreferrer nofollow" className="text-xs text-brand-600 hover:underline">See the page</a>}</div></li>)}</ul></Card>}
          {actions.length > 0 && <Card id="actions" className="flex scroll-mt-6 flex-col gap-2.5"><h2 className={h2}>Recommended actions</h2><ol className="flex flex-col gap-2.5">{actions.map((t, i) => <li key={t} className="flex items-center gap-3 rounded-xl bg-app p-3.5 text-sm font-medium"><NumberDot n={i + 1} />{t}</li>)}</ol></Card>}
        </div>
        <nav aria-label="On this page" className="no-print sticky top-8 hidden flex-col gap-2.5 text-[13px] xl:flex">
          <span className="text-[11px] font-semibold tracking-[0.08em] text-muted">ON THIS PAGE</span>
          {contents.map(([id, label], i) => <a key={id} href={`#${id}`} className={`border-l-[3px] pl-2.5 leading-[18px] hover:text-brand-600 ${i ? "border-line text-soft" : "border-brand-600 font-semibold text-brand-600"}`}>{label}</a>)}
        </nav>
      </div>
    </>
  );
}
