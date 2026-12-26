import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { AdminLog } from "@/lib/types";
import { LogRow, Pager } from "../parts";

export const metadata: Metadata = { title: "Admin history" };

export default async function History({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = Math.max(1, Number.parseInt([(await searchParams).page ?? ""].flat()[0]) || 1);
  const { entries, pages } = await api<{ entries: AdminLog[]; pages: number }>(`/admin/history?page=${page}`);
  return (
    <>
      <PageHeader title="History" sub="Every change made by an admin. Entries cannot be edited here." />
      <Card><ul>{!entries.length && <li className="text-sm text-soft">No changes yet.</li>}{entries.map((e) => <LogRow key={e.id} entry={e} />)}</ul></Card>
      <Pager page={page} pages={pages} link={(n) => `/admin/history?page=${n}`} />
    </>
  );
}
