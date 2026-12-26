"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { StartResearch } from "@/components/research";
import { Bar, Button, ErrorText } from "@/components/ui";
import { watchJob } from "@/lib/research";
import type { ResearchJob } from "@/lib/types";

// In the order of `step` in the Backend's research service.
const steps = ["Building your business profile", "Finding your competitors", "Reading competitor websites", "Comparing and preparing recommendations"];

const text = {
  none: ["Ready to research your market", "Spikey will build your business profile and find your competitors."],
  running: ["Researching your market", "Spikey is building your business profile and finding your competitors."],
  done: ["Your research is ready", "Your profile, competitors and recommendations have been updated."],
  failed: ["The research did not finish", "Anything found before it stopped has been saved."],
};

export function Progress({ job: first }: { job: ResearchJob | null }) {
  const [job, setJob] = useState(first);
  useEffect(() => {
    if (first?.status !== "running") return;
    const stop = new AbortController();
    watchJob(first.id, setJob, stop.signal);
    return () => stop.abort();
  }, [first]);

  const status = job?.status ?? "none";
  const running = status === "running";
  const current = status === "done" ? steps.length : (job?.step ?? -1);
  const [title, sub] = text[status];
  return (
    <div className="mx-auto flex max-w-[560px] flex-col items-center gap-7 rounded-[20px] border border-line bg-white px-6 py-10 md:px-12">
      {running && <div className="size-[72px] rounded-full border-8 border-line border-t-brand-600 border-r-brand-600 motion-safe:animate-spin" />}
      <div role="status" className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-[26px] font-bold tracking-[-0.012em]">{title}</h1>
        <p className="max-w-[440px] text-[15px]/[22px] text-soft">{sub}</p>
      </div>
      {job && <div className="flex w-full flex-col gap-2 text-[13px] font-semibold text-brand-600"><Bar value={job.progress} label="Research progress" />{job.progress}% complete</div>}
      {status === "failed" && <ErrorText>{job?.error ?? "Please try again."}</ErrorText>}
      <ol className="flex w-full flex-col gap-3.5 text-[15px]">
        {steps.map((s, i) => (
          <li key={s} aria-current={running && i === current ? "step" : undefined} className={`flex items-center gap-3 ${i === current ? "font-semibold" : i > current ? "text-muted" : ""}`}>
            <span className={`grid size-6 place-items-center rounded-full ${i < current ? "bg-success-600 text-white" : i === current ? "bg-brand-100" : "bg-subtle"}`}>
              {i < current && <Icon name="check" size={14} />}{i === current && <span className="size-2.5 rounded-full bg-brand-600" />}
            </span>{s}
          </li>
        ))}
      </ol>
      {running && <p className="text-[13px]/[19px] text-muted">This can take a few minutes. It keeps going if you leave this page.</p>}
      <div className="flex flex-wrap justify-center gap-3">
        {(status === "none" || status === "failed") && <StartResearch>{job ? "Try again" : "Start research"}</StartResearch>}
        <Button href="/dashboard" variant={status === "done" ? "primary" : "outline"}>Go to dashboard</Button>
      </div>
    </div>
  );
}
