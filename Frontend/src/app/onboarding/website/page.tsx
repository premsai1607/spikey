import Link from "next/link";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import type { Answers } from "@/lib/types";
import { field, Question, Step } from "../step";

export default async function Website() {
  const saved = await api<Answers>("/business/answers");
  return (
    <Step next="/onboarding/business" step={1} name="Your website" title="Let's start with your website" sub="We'll read it to build your business profile. Your own answers always win over what we find.">
      <Question label="Company website">
        <div className="relative"><Icon name="globe" size={20} className="absolute left-4 top-4 text-icon-muted" /><input name="website" defaultValue={saved.website} inputMode="url" autoComplete="url" autoCapitalize="none" aria-label="Company website" placeholder="yourcompany.com" className={`${field} pl-[46px]`} /></div>
      </Question>
      <div className="flex flex-col gap-3">
        <h2 className="text-[11px] font-bold tracking-[0.08em] text-muted">WHAT WE&apos;LL PICK UP</h2>
        <ul className="flex flex-wrap gap-2 text-sm font-medium text-soft">
          {["Products and pricing", "Brand and messaging", "Target customers", "Team and locations"].map((t) => <li key={t} className="rounded-full border border-line-strong bg-white px-4 py-2.5">{t}</li>)}
        </ul>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/onboarding/business" className="text-sm font-semibold text-soft hover:text-ink">I don&apos;t have a website yet</Link>
        <Button type="submit" className="h-12 w-[200px] text-[15px]">Continue</Button>
      </div>
    </Step>
  );
}
