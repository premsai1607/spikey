import { send } from "./send";
import type { ResearchJob } from "./types";

export type ResearchRequest = { kind: "full" | "insights" } | { kind: "competitor"; slug: string };

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Calls `onChange` every few seconds until the job has ended or `signal` is aborted. */
export async function watchJob(id: number, onChange: (job: ResearchJob) => void, signal?: AbortSignal) {
  while (!signal?.aborted) {
    // A failed check is not a failed job, so keep trying.
    const job = await send<ResearchJob>("GET", `/research/${id}`).catch(() => null);
    if (signal?.aborted) return;
    if (job) onChange(job);
    if (job && job.status !== "running") return;
    await wait(2500);
  }
}

/** Starts research and waits for it. Throws an Error with a message fit to show. */
export async function runResearch(request: ResearchRequest) {
  let last = await send<ResearchJob>("POST", "/research", request);
  await watchJob(last.id, (job) => { last = job; });
  if (last.status === "failed") throw new Error(last.error ?? "The research failed. Please try again.");
}
