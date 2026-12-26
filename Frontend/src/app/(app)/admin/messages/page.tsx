import type { Metadata } from "next";
import { Card, PageHeader, Tag } from "@/components/ui";
import { api } from "@/lib/api";
import { day } from "@/lib/format";
import type { ContactMessage } from "@/lib/types";
import { Pager } from "../parts";
import { MessageControls } from "./message-controls";

export const metadata: Metadata = { title: "Messages" };

export default async function Messages({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = Math.max(1, Number.parseInt([(await searchParams).page ?? ""].flat()[0]) || 1);
  const { messages, pages } = await api<{ messages: ContactMessage[]; pages: number }>(`/admin/messages?page=${page}`);
  return (
    <>
      <PageHeader title="Messages" sub="Sent from the contact page. Senders type their own address, so check who it is before you change an account." />
      {!messages.length && <Card className="text-sm text-soft">No messages yet.</Card>}
      <ul className="flex flex-col gap-4">
        {messages.map((m) => (
          <li key={m.id}>
            <Card className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <h2 className="text-[15px] font-semibold break-words">{m.name}</h2>
                <span className="min-w-0 text-[13px] break-all text-soft">{m.email}</span>
                <span className="text-[13px] text-muted">{day(m.createdAt)}</span>
                <Tag tone={m.done ? "neutral" : "accent"}>{m.done ? "Done" : "New"}</Tag>
              </div>
              <p className="text-sm/[22px] break-words whitespace-pre-wrap">{m.text}</p>
              <MessageControls message={m} />
            </Card>
          </li>
        ))}
      </ul>
      <Pager page={page} pages={pages} link={(n) => `/admin/messages?page=${n}`} />
    </>
  );
}
