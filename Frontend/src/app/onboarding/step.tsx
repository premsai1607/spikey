import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { OnboardingForm } from "./form";

const total = 5;

export function Step({ step, name, title, sub, note, next, research, children }: { next: string; research?: boolean; step: number; name: string; title: string; sub?: string; note?: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        <div className="flex justify-between text-[13px]"><span className="font-semibold text-brand-600">Step {step} of {total}</span><span className="text-muted">{name}</span></div>
        <div className="flex gap-1.5" aria-hidden>
          {Array.from({ length: total }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < step ? "bg-brand-600" : "bg-line"}`} />)}
        </div>
      </div>
      <div className="flex flex-col gap-6 md:rounded-[20px] md:border md:border-line md:bg-white md:p-10">
        <div className="flex flex-col gap-2">
          <h1 className="text-[26px] font-bold tracking-[-0.015em] md:text-[30px]">{title}</h1>
          {sub && <p className="text-base/6 text-soft">{sub}</p>}
          {note && <p className="text-sm text-muted">{note}</p>}
        </div>
        <OnboardingForm next={next} research={research}>{children}</OnboardingForm>
      </div>
    </div>
  );
}

export function Question({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <h2 className="text-[15px] font-semibold">{label}</h2>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      {children}
    </div>
  );
}

export function Actions({ back }: { back: string }) {
  return (
    <div className="flex justify-between gap-2.5">
      <Button href={back} variant="outline" className="h-12 w-[110px] text-[15px]">Back</Button>
      <Button type="submit" className="h-12 flex-1 text-[15px] md:w-40 md:flex-none">Continue</Button>
    </div>
  );
}

export const field = "w-full rounded-xl border border-line-strong bg-white px-4 py-3.5 text-[15px]/[22px] placeholder:text-muted";
