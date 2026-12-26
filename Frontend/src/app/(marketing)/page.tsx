import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui";
import { Demo } from "./demo";
import { Cta, FeatureGrid, Glow, Heading, infoCard, OfferLine, Pill, Plans, ProductMock, StartFree, wrap } from "./sections";

const everyday = "Start free and upgrade when you need more.";
const steps = [
  ["Add your website", "We read your site and learn your business."],
  ["Answer 20 questions", "Tell us about customers, goals and challenges."],
  ["Get your playbook", "Competitors, comparisons and next steps, ready."],
];

export default function Home() {
  return (
    <>
      <Glow className="-left-[120px] top-[120px] h-[420px] w-[520px]" />
      <Glow className="right-[-120px] top-[80px] h-[460px] w-[560px]" />
      <section className={`${wrap} grid items-center gap-12 py-14 lg:grid-cols-[1fr_minmax(0,560px)]`}>
        <div className="flex flex-col gap-[22px]">
          <Pill>AI competitor intelligence</Pill>
          <h1 className="max-w-[600px] text-[42px]/[1.1] font-bold tracking-[-0.03em] md:text-[60px]/[66px]">Know what your competitors will do next</h1>
          <p className="max-w-[540px] text-lg/[29px] text-soft">Spikey builds your business profile, researches every rival and tells you exactly what to do next.</p>
          <div className="flex flex-wrap gap-3">
            <Button href="/signup" className="px-[22px] py-[15px] text-[15px]">Start free<Icon name="arrowRight" /></Button>
            <Button href="#demo" variant="outline" className="rounded-full px-[22px] py-[15px] text-[15px]">See the demo</Button>
          </div>
          <p className="flex items-center gap-2 text-sm text-muted"><Icon name="check" className="text-success-600" />No credit card needed  ·  Setup in 5 minutes</p>
        </div>
        <ProductMock />
      </section>
      <section className={`${wrap} flex flex-col gap-9 py-[72px]`}>
        <Heading pill="How it works" title="From website to strategy in three steps" sub="Answer a few questions and let AI do the research." />
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className={infoCard}>
              <span className="grid size-10 place-items-center rounded-full bg-brand-600 text-[17px] font-bold text-white">{i + 1}</span>
              <h3 className="text-[19px] font-semibold tracking-[-0.005em]">{title}</h3>
              <p className="max-w-[300px] text-[15px]/[23px] text-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className={`${wrap} flex flex-col gap-9 py-[72px]`}>
        <Heading pill="Features" title="Everything you need to stay ahead" />
        <FeatureGrid />
      </section>
      <section id="demo" className={`${wrap} flex scroll-mt-4 flex-col gap-9 py-[72px]`}>
        <Heading pill="Product demo" title="See Spikey in action" sub="Click through a sample account, from your profile to your first weekly report." />
        <Demo />
      </section>
      <section className={`${wrap} flex flex-col gap-9 py-[72px]`}>
        <Heading pill="Pricing" title="Simple plans that grow with you" sub={<Suspense fallback={everyday}><OfferLine otherwise={everyday} /></Suspense>} />
        <Plans />
      </section>
      <Cta title="Start beating your competitors today" action={<Suspense fallback="Start free"><StartFree /></Suspense>} />
    </>
  );
}
