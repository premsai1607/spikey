import type { Metadata } from "next";
import { EmailSwitch } from "@/components/email-switch";
import { Button, DarkCard, Empty, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { rs } from "@/lib/format";
import { findAddOn } from "@/lib/offer";
import type { Catalog, Report, User } from "@/lib/types";
import { ReportTabs } from "./report-list";

export const metadata: Metadata = { title: "Reports" };

export default async function Reports() {
  const [reports, catalog, user] = await Promise.all([api<Report[]>("/reports"), api<Catalog>("/catalog"), api<User>("/auth/me")]);
  const paid = user.plan !== "free";
  const custom = findAddOn(catalog, "report");
  return (
    <>
      <PageHeader title="Reports" sub={paid ? "A new report every Monday, with what changed at your competitors and what to do about it." : "Your competitor reports."} />
      {paid && <EmailSwitch user={user} preference="reportEmail" label="Weekly report by email" what="reports" note={`Every Monday to ${user.email}.`} />}
      {!reports.length && (paid
        ? <Empty title="Your first report comes on a Monday" action={<Button href="/agents">See my agents</Button>}>It covers what your AI agents find during the week, so you need at least one active agent.</Empty>
        : <Empty title="Get a report every Monday" action={<Button href="/billing">See the plans</Button>}>Weekly reports come with the Pro and Business plans. They show what changed at your competitors and what to do next.</Empty>)}
      {reports.length > 0 && <ReportTabs reports={reports}>
        {custom && <DarkCard eyebrow="ADD-ON" title="Need a deep dive?" action="Order a report" href="/checkout?addOn=report">Order a custom report on any market or competitor for {rs(custom.price)}/mo.</DarkCard>}
      </ReportTabs>}
    </>
  );
}
