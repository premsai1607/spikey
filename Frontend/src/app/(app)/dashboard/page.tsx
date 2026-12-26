import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/icon";
import { Button, Letter, Empty, PageHeader, Tag, TextLink } from "@/components/ui";
import { ResearchBanner } from "@/components/research";
import { api } from "@/lib/api";
import type { Dashboard as Data, ResearchJob, User } from "@/lib/types";

export const metadata: Metadata = { title: "Dashboard" };

// Below lg each list is its own card; on lg the whole section becomes the card.
const section = "flex flex-col gap-4 lg:rounded-2xl lg:border lg:border-line lg:bg-white lg:p-6";
const head = "flex items-center justify-between";

const good = { tile: "bg-success-100 text-success-600", text: "text-success-600" };

export default async function Dashboard() {
  const [data, user, job] = await Promise.all([api<Data>("/dashboard"), api<User>("/auth/me"), api<ResearchJob | null>("/research")]);
  const first = user.name.split(" ")[0];
  const hour = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const stats: { label: string; short: string; value: string; note: string; icon: IconName; tile: string; text: string }[] = [
    { label: "Competitors tracked", short: "Competitors", value: String(data.competitors.total), note: `+${data.competitors.new} new this week`, icon: "target", ...good },
    { label: "Market position", short: "Position", value: data.marketPosition === null ? "None yet" : `${data.marketPosition}/100`, note: "AI estimate", icon: "trend", ...good },
    { label: "Open opportunities", short: "Opportunities", value: String(data.opportunities.total), note: `${data.opportunities.highImpact} high impact`, icon: "sparkle", tile: "bg-brand-100 text-icon-active", text: "text-brand-600" },
    { label: "Threat alerts", short: "Threats", value: String(data.alerts.unread), note: `${data.alerts.needAction} needs action`, icon: "bell", tile: "bg-danger-100 text-[#f04438]", text: "text-danger-600" },
  ];
  return (
    <>
      <PageHeader title={<><span className="md:hidden">Hi, {first}</span><span className="hidden md:inline">{greeting}, {first}</span></>} sub={<><span className="md:hidden">What changed this week</span><span className="hidden md:inline">Here is what changed in your market this week.</span></>} />
      <ResearchBanner job={job} />
      {!data.competitors.total && job?.status !== "running" && <Empty title="Find out who you are up against" action={<Button href="/onboarding/website">Set up my business</Button>}>Answer a few questions about your business. We will build your profile, find your competitors and recommend what to do next.</Empty>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-1 rounded-2xl border border-line bg-white p-4 lg:gap-2.5 lg:p-5">
            <div className="flex items-center justify-between text-xs font-medium text-soft lg:text-[13px]">
              <span className="lg:hidden">{s.short}</span><span className="hidden lg:inline">{s.label}</span>
              <span className={`hidden size-8 place-items-center rounded-[10px] lg:grid ${s.tile}`}><Icon name={s.icon} /></span>
            </div>
            <span className="text-2xl font-bold tracking-[-0.02em] lg:text-[32px]">{s.value}</span>
            <span className={`text-xs font-medium lg:text-[13px] ${s.text}`}>{s.note}</span>
          </div>
        ))}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <section className={`${section} order-last lg:order-none`}>
          <div className={head}><h2 className="text-[17px] font-semibold">Competitor activity</h2><TextLink href="/alerts">View all</TextLink></div>
          <ul className="flex flex-col rounded-2xl border border-line bg-white p-2 md:p-4 lg:gap-4 lg:rounded-none lg:border-0 lg:p-0">
            {!data.activity.length && <li className="p-2.5 text-sm text-soft lg:p-0">No changes recorded yet.</li>}
            {data.activity.map(({ id, competitor: name, title: text, tag, time: when }) => (
              <li key={id} className="flex items-center gap-3.5 p-2.5 lg:px-0">
                <Letter>{name[0]}</Letter>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="text-sm font-semibold">{name}</span><span className="text-[13px] text-soft">{text}</span></div>
                <Tag>{tag}</Tag>
                <span className="hidden w-[76px] text-xs text-muted sm:block">{when}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className={section}>
          <div className={head}><h2 className="text-[17px] font-semibold">Next best actions</h2><TextLink href="/insights">See all</TextLink></div>
          <div className="grid items-start gap-4 md:grid-cols-3 md:gap-3 lg:grid-cols-1 lg:gap-4">
            {!data.actions.length && <p className="text-sm text-soft">No open actions right now.</p>}
            {data.actions.map(({ id, type, impact, title, text }) => (
              <article key={id} className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-4 lg:rounded-xl lg:bg-app">
                <Tag>{type === "Quick win" ? type : `${impact} impact`}</Tag><h3 className="text-[15px] font-semibold">{title}</h3><p className="text-[13px]/[19px] text-soft">{text}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
      <section className="flex flex-col items-stretch justify-between gap-4 rounded-2xl bg-ink p-5 text-white md:flex-row md:items-center lg:p-6">
        <div className="flex max-w-[620px] flex-col gap-1"><h2 className="text-lg font-bold tracking-[-0.005em]">Let AI watch your competitors for you</h2><p className="text-sm/5 opacity-80">Create agents that track pricing, launches, funding and hiring.</p></div>
        <Button href="/agents/new" className="px-[18px] py-3">Create an AI agent<Icon name="arrowRight" /></Button>
      </section>
    </>
  );
}
