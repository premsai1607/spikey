import type { Metadata } from "next";
import Link from "next/link";
import { company } from "@/lib/company";
import { linkClass } from "../legal";
import { Cta, Heading, infoCard, wrap } from "../sections";

export const metadata: Metadata = { title: "About", description: "Why Spikey exists, who it is for, and how it works." };

// Each of these is something the app does today. Change them together with it.
const promises = [
  ["We show where it came from", "Alerts and insights link to the pages they are based on, so you can check them yourself."],
  ["We say when we do not know", "If a price or a team size is not on a rival’s website, our AI is told to leave it out, not to guess."],
  ["We alert you only to changes", "The first check is a starting point. After that, you hear from us when something is different."],
  ["Your data stays yours", "We do not sell it or use it for ads. You can delete your account and everything in it from Settings."],
];

export default function About() {
  return (
    <>
      <div className={`${wrap} pt-14 pb-10`}>
        <Heading h1 pill="About" title="Every business should know what its rivals are doing" sub="Big companies have people who watch the competition all day. Spikey does that work for everyone else." />
      </div>
      <section className={`${wrap} py-10`}>
        <div className="mx-auto flex max-w-[720px] flex-col gap-5 text-[17px]/[28px] text-soft">
          <h2 className="text-[28px]/[1.2] font-bold tracking-[-0.015em] text-ink">Why we make Spikey</h2>
          <p>If you run a small or growing business, you often hear about a rival’s new price or product from a customer. By then you may have lost the sale. Checking every competitor’s website yourself takes hours, and it is the first thing to slip in a busy week.</p>
          <p>Spikey reads those websites for you. It learns what your business does, finds the companies you compete with, and compares them with you. Then its agents keep checking and tell you what changed. You get a short list of things to do next, in plain words.</p>
          <p>We build it for small and medium businesses in India first, and it follows your rivals in other countries too.</p>
        </div>
      </section>
      <section className={`${wrap} flex flex-col gap-9 py-14`}>
        <Heading title="What you can expect from us" />
        <ul className="grid gap-5 md:grid-cols-2">
          {promises.map(([title, text]) => <li key={title} className={infoCard}><h3 className="text-[19px] font-semibold tracking-[-0.005em]">{title}</h3><p className="max-w-[480px] text-[15px]/[23px] text-soft">{text}</p></li>)}
        </ul>
        <p className="mx-auto max-w-[720px] text-center text-[15px]/[24px] text-soft">Spikey uses AI, and AI can be wrong. That is why we show sources, so check them before a big decision. Spikey is made by {company.name}. Have a question or an idea? <Link href="/contact" className={linkClass}>Write to us</Link>.</p>
      </section>
      <Cta title="See what your competitors are up to" action="Start free" />
    </>
  );
}
