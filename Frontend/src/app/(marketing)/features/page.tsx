import type { Metadata } from "next";
import { Icon } from "@/components/icon";
import { Cta, FeatureGrid, Heading, Pill, ProductMock, wrap } from "../sections";

export const metadata: Metadata = { title: "Features" };

const rows = [
  ["Know your business", "AI business profile", "Add your website and answer 20 questions. Spikey builds a profile of your customers, products and goals."],
  ["Find your rivals", "Competitor research and comparison", "Direct, indirect and international competitors with strengths, weaknesses and side-by-side scorecards."],
  ["Stay informed", "AI agents and alerts", "Create agents that track pricing, launches, funding and hiring, then alert you automatically."],
];

export default function Features() {
  return (
    <>
      <div className={`${wrap} py-14`}>
        <Heading h1 pill="Features" title="Your complete competitor intelligence platform" sub="Research, compare, track and act, all in one place." />
      </div>
      {rows.map(([pill, title, text], i) => (
        <section key={title} className={`${wrap} grid items-center gap-x-14 gap-y-8 py-8 ${i % 2 ? "lg:grid-cols-[520px_1fr]" : "lg:grid-cols-[1fr_520px]"}`}>
          <div className={`flex flex-col gap-3.5 ${i % 2 ? "lg:order-last" : ""}`}>
            <Pill>{pill}</Pill>
            <h2 className="max-w-[460px] text-[33px]/10 font-bold tracking-[-0.015em]">{title}</h2>
            <p className="max-w-[460px] text-[17px]/[27px] text-soft">{text}</p>
            <ul className="flex flex-col gap-3.5 text-[15px] font-medium">
              {["Ready in minutes", "No setup or code", "Works across markets"].map((t) => <li key={t} className="flex items-center gap-2.5"><Icon name="check" className="text-icon-gold" />{t}</li>)}
            </ul>
          </div>
          <ProductMock />
        </section>
      ))}
      <section className={`${wrap} flex flex-col gap-9 py-[72px]`}><Heading title="And much more" /><FeatureGrid /></section>
      <Cta title="Try every feature free" action="Start free" />
    </>
  );
}
