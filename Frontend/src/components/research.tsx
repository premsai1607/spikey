"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ComponentProps } from "react";
import { runResearch, watchJob, type ResearchRequest } from "@/lib/research";
import { errorText, send } from "@/lib/send";
import type { ResearchJob } from "@/lib/types";
import { Bar, Button, ErrorText } from "./ui";

/** Runs one piece of research and refreshes the page when it is ready. */
export function ResearchButton({ request, busyLabel, children, ...props }: { request: ResearchRequest; busyLabel: string } & Omit<ComponentProps<typeof Button>, "onClick" | "href">) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async () => {
    setBusy(true);
    setError("");
    await runResearch(request).then(() => router.refresh(), (err) => setError(errorText(err)));
    setBusy(false);
  };
  return <div className="flex flex-col gap-2"><Button {...props} onClick={run} disabled={busy} aria-busy={busy}>{busy ? busyLabel : children}</Button><ErrorText>{error}</ErrorText></div>;
}

/** Starts a full run, then opens the progress page. */
export function StartResearch({ children, ...props }: Omit<ComponentProps<typeof Button>, "onClick" | "href">) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const start = async () => {
    setBusy(true);
    setError("");
    try {
      await send("POST", "/research", { kind: "full" });
      router.push("/onboarding/processing");
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };
  return <div className="flex flex-col gap-2"><Button {...props} onClick={start} disabled={busy}>{children}</Button><ErrorText>{error}</ErrorText></div>;
}

/** Shows a full run that is still going, and refreshes the page as results come in. */
export function ResearchBanner({ job: first }: { job: ResearchJob | null }) {
  const router = useRouter();
  const [job, setJob] = useState(first);
  const id = first?.status === "running" ? first.id : null;
  useEffect(() => {
    if (!id) return;
    const stop = new AbortController();
    let progress = -1;
    watchJob(id, (next) => {
      setJob(next);
      if (next.progress !== progress || next.status !== "running") router.refresh();
      progress = next.progress;
    }, stop.signal);
    return () => stop.abort();
  }, [id, router]);
  if (!id || job?.status !== "running") return null;
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-brand-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">Spikey is researching your market. Results appear here as they are found.<Link href="/onboarding/processing" className="text-[13px] text-brand-600 hover:underline">See progress</Link></div>
      <Bar value={job.progress} label="Research progress" />
    </section>
  );
}
