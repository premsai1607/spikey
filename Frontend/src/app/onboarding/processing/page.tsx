import { api } from "@/lib/api";
import type { ResearchJob } from "@/lib/types";
import { Progress } from "./progress";

export default async function Processing() {
  const job = await api<ResearchJob | null>("/research");
  return <Progress key={job?.id} job={job} />;
}
