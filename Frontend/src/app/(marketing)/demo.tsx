"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icon";
import { Bar, Button, NumberDot, Tag } from "@/components/ui";

// Every company and number here is invented, and the page says so. Show only what the app really does.
const box = "rounded-xl border border-line bg-white";
const small = "text-[13px]/[19px] text-soft";

const profile = (
  <div className="flex flex-col gap-3">
    <div className={`${box} flex flex-col gap-1.5 p-4`}><h4 className="text-[17px] font-semibold">Greenleaf</h4><p className={small}>Delivery software for mid-sized retailers in India: route planning, a driver app and live customer tracking.</p></div>
    <dl className="grid grid-cols-2 gap-3">{[["Industry", "Logistics software"], ["Sells to", "Retail, FMCG"], ["Main goal", "Reach Rs 5 Cr a year"], ["Challenge", "Bigger rivals discount"]].map(([k, v]) => <div key={k} className={`${box} flex flex-col gap-1 p-3.5`}><dt className="text-xs text-soft">{k}</dt><dd className="text-sm font-semibold">{v}</dd></div>)}</dl>
    <div className={`${box} flex flex-col gap-2 p-4`}><h4 className="text-sm font-semibold">What makes it different</h4><ul className="flex flex-col gap-2">{["Built for Indian roads and addresses", "Live in 2 weeks", "Priced for mid-sized fleets"].map((t) => <li key={t} className={`flex items-center gap-2 ${small}`}><Icon name="check" size={14} className="text-icon-gold" />{t}</li>)}</ul></div>
  </div>
);

const rivals = (
  <div className="flex flex-col gap-3">
    <ul className={`${box} px-4`}>
      {([["Acme Logistics", "Direct", 82, "High threat"], ["RouteWise", "Direct", 76, "High threat"], ["Dropzy", "International", 61, "Medium threat"]] as const).map(([name, type, overlap, threat]) => (
        <li key={name} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3.5 first:border-0">
          <span className="flex flex-1 basis-32 flex-col gap-0.5 text-sm font-semibold">{name}<span className="text-xs font-normal text-soft">{type}</span></span>
          <span className="flex w-28 flex-col gap-1.5 text-xs text-soft">{overlap}% overlap<Bar value={overlap} label={`Market overlap with ${name}`} height="h-1.5" /></span>
          <Tag>{threat}</Tag>
        </li>
      ))}
    </ul>
    <table className={`${box} w-full border-separate border-spacing-0 text-left text-xs sm:text-[13px]`}>
      <thead className="text-xs text-soft"><tr>{["", "You", "Acme", "RouteWise"].map((h, i) => <th key={i} scope="col" className="px-2 py-3 font-medium sm:px-3">{h || <span className="sr-only">Compared</span>}</th>)}</tr></thead>
      <tbody>{[["Price from", "Rs 8,000", "Rs 6,500", "Rs 9,000"], ["Go live", "2 weeks", "6 weeks", "4 weeks"], ["Open API", "No", "Yes", "Yes"]].map(([label, ...cells]) => <tr key={label}><th scope="row" className="border-t border-line px-2 py-3 sm:px-3 font-medium text-soft">{label}</th>{cells.map((c, i) => <td key={i} className={`border-t border-line px-2 py-3 sm:px-3 ${i ? "" : "font-semibold"}`}>{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
);

const advice = (
  <ul className="flex flex-col gap-3">
    {([["Threat", "Do not match Acme’s price cut", "Matching it would cost you margin. Sell your 2-week setup instead: Acme needs 6 weeks.", ["Acme pricing page", "Setup times"]], ["Opportunity", "Plan an open API", "Acme and RouteWise both offer one. It is your biggest feature gap.", ["Feature comparison"]], ["Quick win", "Promise a 2-week start", "You are the fastest of the group. Put it on your home page.", ["Your own answers"]]] as const).map(([type, title, text, evidence]) => (
      <li key={title} className={`${box} flex flex-col items-start gap-2 p-4`}><Tag>{type}</Tag><h4 className="text-[15px] font-semibold">{title}</h4><p className={small}>{text}</p><p className="text-xs text-soft">Based on: {evidence.join(", ")}</p></li>
    ))}
  </ul>
);

const agent = (
  <div className="flex flex-col gap-3">
    <div className={`${box} flex flex-wrap items-center gap-3 p-4`}><span className="grid size-10 place-items-center rounded-[10px] bg-warning-100 text-warning-600"><Icon name="bot" size={20} /></span><span className="flex flex-1 basis-40 flex-col gap-0.5 text-sm font-semibold">Pricing watcher<span className="text-xs font-normal text-soft">Reads 3 competitor websites every day at 9:00</span></span><Tag>Active</Tag></div>
    <ul className={`${box} px-4`}>
      {[["Pricing", "Acme cut its Pro plan", "Rs 7,650 → Rs 6,500", "Today"], ["Product", "RouteWise launched live tracking", "New on its changelog", "Yesterday"], ["Growth", "Dropzy is hiring in Dubai", "3 → 12 open roles", "Monday"]].map(([tag, title, detail, when]) => (
        <li key={title} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line py-3.5 first:border-0"><span className="flex flex-1 basis-44 flex-col gap-0.5 text-sm font-semibold">{title}<span className="text-[13px] font-normal text-soft">{detail}</span></span><Tag>{tag}</Tag><span className="text-xs text-soft">{when}</span></li>
      ))}
    </ul>
    <p className={small}>You see it in the app and get one email. Every alert links to the page it was found on.</p>
  </div>
);

const report = (
  <div className="flex flex-col gap-3">
    <div className="grid grid-cols-3 gap-3">{[["Changes", "3"], ["Checked", "3"], ["Open insights", "4"]].map(([k, v]) => <div key={k} className={`${box} flex flex-col gap-1 p-3.5 text-xs text-soft`}>{k}<b className="text-xl text-ink">{v}</b></div>)}</div>
    <div className={`${box} flex flex-col gap-1.5 p-4`}><h4 className="text-sm font-semibold">Summary</h4><p className={small}>Acme cut its Pro plan by 15% and RouteWise launched live tracking. Both target your retail customers. Dropzy is growing in Dubai, not yet in India.</p></div>
    <div className={`${box} flex flex-col gap-2.5 p-4`}><h4 className="text-sm font-semibold">Do this next week</h4><ol className="flex flex-col gap-2.5">{["Offer a 14-day trial instead of a discount", "Put your 2-week setup on the home page"].map((t, i) => <li key={t} className={`flex items-center gap-2.5 ${small}`}><NumberDot n={i + 1} />{t}</li>)}</ol></div>
  </div>
);

const steps: { id: string; icon: IconName; label: string; title: string; text: string; screen: ReactNode }[] = [
  { id: "profile", icon: "building", label: "Your business", title: "It learns your business", text: "Add your website and answer a few questions. AI writes your profile.", screen: profile },
  { id: "rivals", icon: "target", label: "Competitors", title: "It finds and compares your rivals", text: "Prices, features and threat level, side by side with you.", screen: rivals },
  { id: "advice", icon: "sparkle", label: "Recommendations", title: "It tells you what to do", text: "Clear next steps, each with the facts behind it.", screen: advice },
  { id: "agents", icon: "bot", label: "AI agents", title: "It keeps watching for you", text: "Agents read your rivals’ websites and alert you when something changes.", screen: agent },
  { id: "report", icon: "doc", label: "Weekly report", title: "It sums up your week", text: "One report every Monday, in the app and by email.", screen: report },
];

/** A click-through of the product with sample data. */
export function Demo() {
  const [now, setNow] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const last = now === steps.length - 1;
  const show = (i: number) => {
    setNow(i);
    // On a phone the tabs scroll sideways and sit above the screen: go back to them, where the next step starts.
    tabs.current[i]?.scrollIntoView({ block: "nearest", inline: "center" });
  };
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: now + 1, ArrowDown: now + 1, ArrowLeft: now - 1, ArrowUp: now - 1, Home: 0, End: steps.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + steps.length) % steps.length;
    show(next);
    tabs.current[next]?.focus({ preventScroll: true });
  };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
      <div role="tablist" aria-label="Product demo" onKeyDown={onKey} className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 md:mx-0 md:px-0.5 lg:flex-col">
        {steps.map(({ id, icon, label }, i) => (
          <button key={id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`demo-tab-${id}`} aria-controls={`demo-${id}`} aria-selected={i === now} tabIndex={i === now ? 0 : -1} onClick={() => show(i)}
            className={`flex shrink-0 scroll-my-4 items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors lg:py-4 lg:text-[15px] ${i === now ? "border-ink bg-ink text-white" : "border-line bg-white text-soft hover:border-line-strong"}`}>
            <Icon name={icon} size={20} className={i === now ? "text-accent" : "text-icon-gold"} />{label}
          </button>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-5 rounded-[24px] border border-line bg-subtle p-4 sm:p-7">
        {/* All screens share one grid cell, so the box keeps the height of the tallest and the page does not jump. */}
        <div className="grid">
          {steps.map(({ id, title, text, screen }, i) => (
            <div key={id} role="tabpanel" id={`demo-${id}`} aria-labelledby={`demo-tab-${id}`} tabIndex={0} className={`col-start-1 row-start-1 flex min-w-0 flex-col gap-4 rounded-lg ${i === now ? "" : "invisible"}`}>
              <div className="flex flex-col gap-1"><h3 className="text-xl font-bold tracking-[-0.01em]">{title}</h3><p className="text-[15px]/[22px] text-soft">{text}</p></div>
              {screen}
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-soft">Sample data. These companies are made up.</p>
          <div className="flex gap-2.5">
            <Button variant="outline" disabled={!now} onClick={() => show(now - 1)}>Back</Button>
            {last ? <Button href="/signup">Try it with your business</Button> : <Button onClick={() => show(now + 1)}>Next</Button>}
          </div>
        </div>
      </div>
    </div>
  );
}
