import Link from "next/link";
import { Eyebrow, Logo } from "@/components/ui";

const benefits = ["Direct, indirect and international competitor research", "AI recommendations built around your goals", "Agents that track pricing, launches and growth"];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row lg:bg-white">
      <aside className="flex flex-col justify-between gap-6 rounded-b-[28px] bg-ink px-6 py-7 text-white lg:w-[44.5%] lg:max-w-[640px] lg:rounded-none lg:p-16">
        <Link href="/" className="self-start"><Logo tone="cream" /></Link>
        <div className="flex flex-col gap-6">
          <p className="max-w-[500px] text-[28px]/[34px] font-bold tracking-[-0.02em] lg:text-[44px]/[52px]">Know what your competitors will do next.</p>
          <p className="hidden max-w-[460px] text-[17px]/[26px] opacity-70 lg:block">Spikey researches your market, compares rivals and tells you exactly what to do next.</p>
          <ul className="hidden flex-col gap-3.5 lg:flex">
            {benefits.map((b) => <li key={b} className="flex items-center gap-3 text-[15px] text-white/90"><span className="size-2 shrink-0 rounded-full bg-accent" />{b}</li>)}
          </ul>
        </div>
        <div className="hidden flex-col gap-2.5 rounded-2xl border border-white/16 bg-white/7 p-5 lg:flex">
          <Eyebrow>PRICING ALERT</Eyebrow>
          <p className="text-base font-semibold">Acme Corp cut its Pro plan price by 15%</p>
          <p className="text-sm/[21px] opacity-70">Suggested move: lead with your onboarding support instead of matching the discount.</p>
        </div>
      </aside>
      <main className="flex flex-1 items-start justify-center px-6 py-7 lg:items-center">{children}</main>
    </div>
  );
}
