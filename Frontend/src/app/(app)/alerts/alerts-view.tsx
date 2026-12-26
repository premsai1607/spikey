"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Tabs } from "@/components/controls";
import { Button, Card, ErrorText, PageHeader, Tag } from "@/components/ui";
import { EmailSwitch } from "@/components/email-switch";
import { errorText, send } from "@/lib/send";
import type { Alert, User } from "@/lib/types";

export function AlertsView({ alerts, user }: { alerts: Alert[]; user: User }) {
  const router = useRouter();
  const [tab, setTab] = useState("All");
  const [error, setError] = useState("");
  const tags = [...new Set(alerts.map((a) => a.tag))];
  const shown = alerts.filter((a) => tab === "All" || a.tag === tab);
  const unread = alerts.filter((a) => !a.isRead).length;
  const save = (work: Promise<unknown>) => {
    setError("");
    work.then(() => router.refresh(), (err) => setError(errorText(err)));
  };
  return (
    <>
      <PageHeader title="Alerts" sub={`${unread} unread  ·  Alerts from your agents appear here.`}><Button variant="outline" icon="check" onClick={() => save(send("POST", "/alerts/read-all"))} disabled={!unread}>Mark all read</Button></PageHeader>
      <Tabs active={tab} onChange={setTab} items={[{ label: "All", count: alerts.length }, ...tags.map((label) => ({ label, count: alerts.filter((a) => a.tag === label).length }))]} />
      <EmailSwitch user={user} preference="alertEmail" label="Email alerts" what="alerts" note={`One email to ${user.email} after a check that finds something.`} />
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-col gap-3">
        {!shown.length && <Card className="text-sm text-soft">No alerts yet.</Card>}
        {[...new Set(shown.map((a) => a.day))].map((day) => (
          <section key={day} className="flex flex-col gap-3">
            <h2 className="text-[11px] font-semibold tracking-[0.08em] text-muted">{day}</h2>
            <ul className="rounded-2xl border border-line bg-white p-1.5">
              {shown.filter((a) => a.day === day).map((a) => {
                const isNew = !a.isRead;
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-3.5 border-t border-line p-3.5 first:border-0">
                    <span className={`size-2 rounded-full ${isNew ? "bg-brand-600" : ""}`}>{isNew && <span className="sr-only">Unread</span>}</span>
                    <div className="flex min-w-[180px] flex-1 flex-col gap-[3px]"><h3 className={`text-[15px] ${isNew ? "font-semibold" : "font-medium"}`}>{a.title}</h3>{a.detail && <p className="text-[13px] text-soft">{a.detail}</p>}<p className="flex gap-2 text-xs text-muted">{a.agent}{a.source && <a href={a.source} target="_blank" rel="noreferrer nofollow" className="text-brand-600 hover:underline">See the page</a>}</p></div>
                    <Tag>{a.tag}</Tag><span className="w-[70px] text-xs text-muted">{a.time}</span>
                    <Button href={a.slug ? `/competitors/${a.slug}` : "/competitors"} variant="outline" className="py-[7px]">View</Button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
