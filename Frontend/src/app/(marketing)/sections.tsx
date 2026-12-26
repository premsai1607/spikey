import { Suspense, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icon";
import { Button } from "@/components/ui";
import { publicCatalog } from "@/lib/catalog";
import { rs } from "@/lib/format";
import { offerText, planLines, planNames, proPromo } from "@/lib/offer";

export const wrap = "mx-auto max-w-[1440px] px-5 md:px-10 xl:px-20";

export function Pill({ children, accent }: { children: string; accent?: boolean }) {
  return <span className={`self-start rounded-full px-3 py-[5px] text-xs/[15px] font-semibold ${accent ? "bg-accent text-ink" : "bg-brand-100 text-brand-600"}`}>{children}</span>;
}

export function Heading({ pill, title, sub, h1 }: { pill?: string; title: ReactNode; sub?: ReactNode; h1?: boolean }) {
  const H = h1 ? "h1" : "h2";
  return (
    <div className="mx-auto flex max-w-[760px] flex-col items-center gap-3 text-center">
      {pill && <div className="flex"><Pill>{pill}</Pill></div>}
      <H className="text-[32px]/[1.2] font-bold tracking-[-0.02em] text-balance md:text-[40px]/[48px]">{title}</H>
      {sub && <p className="text-[17px]/[26px] text-soft">{sub}</p>}
    </div>
  );
}

export function Glow({ className }: { className: string }) {
  return <div aria-hidden className={`pointer-events-none absolute -z-10 rounded-full bg-[#fde6a4] blur-[80px] ${className}`} />;
}

export function ProductMock() {
  return (
    <div className="flex w-full flex-col gap-3.5 rounded-[20px] border border-line bg-white p-5 shadow-[0_20px_50px_rgb(250_189_58/0.22)]">
      <div className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="size-2.5 rounded-full bg-line-strong" />)}</div>
      <div className="grid grid-cols-3 gap-2.5">
        {[["Market position", "72/100"], ["Competitors", "14"], ["New alerts", "3"]].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5 rounded-xl bg-app p-3.5 text-[11px] text-muted">{label}<b className="text-xl text-ink">{value}</b></div>
        ))}
      </div>
      {[["Acme cut its Pro plan by 15%", "Pricing"], ["RouteWise launched live tracking", "Product"], ["ShipFast raised $12M Series A", "Funding"]].map(([text, tag], i) => (
        <div key={tag} className="flex items-center justify-between gap-3 rounded-xl bg-app p-3 text-[13px] font-medium">{text}<span className="flex"><Pill accent={i === 0}>{tag}</Pill></span></div>
      ))}
    </div>
  );
}

const features: [IconName, string, string][] = [
  ["target", "Competitor discovery", "Direct, indirect and international rivals found for you."],
  ["sparkle", "AI recommendations", "Plain-language next steps based on your business."],
  ["bot", "Custom AI agents", "Track pricing, launches, funding and hiring."],
  ["globe", "Global coverage", "Watch markets and rivals across countries."],
];

export const infoCard = "flex flex-col gap-3 rounded-[20px] border border-line bg-white p-7";

export function FeatureGrid() {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {features.map(([icon, title, text], i) => (
        <div key={title} className={infoCard}>
          <span className={`grid size-12 place-items-center rounded-xl ${i % 2 ? "bg-warning-100 text-[#ca8b04]" : "bg-brand-100 text-icon-gold"}`}><Icon name={icon} size={24} /></span>
          <h3 className="text-[19px] font-semibold tracking-[-0.005em]">{title}</h3>
          <p className="max-w-[300px] text-[15px]/[23px] text-soft">{text}</p>
        </div>
      ))}
    </div>
  );
}

const cta = { free: "Start free", pro: "Get Pro", business: "Get Business" };

export function Plans() {
  return <Suspense fallback={<div role="status" className="min-h-[420px] text-center text-soft">Loading prices...</div>}><PlanCards /></Suspense>;
}

async function PlanCards() {
  const catalog = await publicCatalog();
  if (!catalog) return <p className="text-center text-soft">Prices cannot be shown right now. Please try again in a few minutes.</p>;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-3">
      {catalog.plans.map((plan) => {
        const { id, price, salePrice } = plan;
        const pro = id === "pro";
        const onSale = salePrice < price;
        return (
          <div key={id} className={`flex flex-col gap-[18px] rounded-[24px] p-6 sm:p-8 ${pro ? "bg-ink text-white" : "border border-line bg-white"}`}>
            <div className="flex h-[25px] items-center justify-between"><h3 className="text-[19px] font-semibold">{planNames[id]}</h3>{pro && onSale && <Pill accent>{`${catalog.promo!.percent}% off`}</Pill>}</div>
            <p className={`flex items-end gap-2 text-sm ${pro ? "text-white/80" : "text-muted"}`}>
              <b className={`text-[40px] tracking-[-0.02em] ${pro ? "text-white" : "text-ink"}`}>{rs(salePrice)}</b><span className="pb-1">/mo</span>
              {onSale && <s className="pb-1 text-muted"><span className="sr-only">Usually </span>{rs(price)}</s>}
            </p>
            <ul className="flex flex-col gap-[18px]">
              {planLines(plan).map((item) => <li key={item} className={`flex items-center gap-2.5 text-[15px] ${pro ? "" : "text-soft"}`}><Icon name="check" className="text-icon-gold" />{item}</li>)}
            </ul>
            <Button href="/signup" variant={id === "free" ? "outline" : "primary"} className={`w-full py-[13px] text-[15px] ${pro ? "rounded-xl" : ""}`}>{cta[id]}</Button>
          </div>
        );
      })}
    </div>
  );
}

/** "Christmas launch: 50% off Pro for 3 months", or `otherwise` when nothing is on offer. */
export async function OfferLine({ otherwise }: { otherwise: string }) {
  const promo = (await publicCatalog())?.promo;
  return promo ? `${promo.label}: ${offerText(promo)}.` : otherwise;
}

export async function StartFree() {
  const catalog = await publicCatalog();
  const promo = catalog && proPromo(catalog);
  return promo ? `Start free with ${promo.percent}% off Pro` : "Start free";
}

export function Cta({ title, action }: { title: ReactNode; action: ReactNode }) {
  return (
    <div className={`${wrap} py-10`}>
      <div className="flex flex-col items-center gap-[18px] rounded-[28px] bg-ink px-6 py-14 text-center text-white">
        <h2 className="text-[30px]/[1.2] font-bold tracking-[-0.02em] md:text-[38px]/[46px]">{title}</h2>
        <Button href="/signup" className="rounded-xl px-[22px] py-[15px] text-[15px]">{action}</Button>
      </div>
    </div>
  );
}
