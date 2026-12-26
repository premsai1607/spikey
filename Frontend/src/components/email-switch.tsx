"use client";

import { useState } from "react";
import { errorText, send } from "@/lib/send";
import type { User } from "@/lib/types";
import { Toggle } from "./controls";
import { Button, Card, ErrorText } from "./ui";

/** Turns one kind of email on or off. Until the address is confirmed, it offers to send the link for that. */
export function EmailSwitch({ user, preference, label, what, note }: { user: User; preference: "alertEmail" | "reportEmail"; label: string; what: string; note: string }) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const resend = () => { setError(""); send("POST", "/auth/resend-confirmation").then(() => setSent(true), (err) => setError(errorText(err))); };
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 text-sm">
      {user.emailVerified ? (
        <><span className="flex min-w-0 flex-col gap-0.5 font-semibold">{label}<span className="text-[13px] font-normal text-soft">{note}</span></span><Toggle label={label} defaultOn={user.preferences[preference]} onChange={(on) => send("PATCH", "/settings/preferences", { [preference]: on })} /></>
      ) : (
        <><span className="flex min-w-0 flex-col gap-0.5 font-semibold">Confirm your email to get {what} by email<span className="text-[13px] font-normal text-soft" role="status">{sent ? `Sent. Open the link in the email to ${user.email}.` : `We only email ${user.email} once you open a link we send there.`}</span></span><Button variant="outline" disabled={sent} onClick={resend}>Email me the link</Button></>
      )}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}
