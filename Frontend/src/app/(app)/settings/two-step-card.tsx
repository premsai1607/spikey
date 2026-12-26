"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/controls";
import { Button, Card, ErrorText, Field, Tag } from "@/components/ui";
import { errorText, send } from "@/lib/send";

/** Only for admins. */
export function TwoStepCard({ on, codesLeft }: { on: boolean; codesLeft: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const reset = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await send("DELETE", "/settings/two-step", Object.fromEntries(new FormData(e.currentTarget)));
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <Card className="flex flex-col items-start gap-4">
      <h2 className="flex items-center gap-2.5 text-lg font-semibold">Two-step login<Tag tone={on ? "success" : "warning"}>{on ? "On" : "Not set up"}</Tag></h2>
      <p className="text-[13px]/[19px] text-soft">{on ? `You type a code from your phone when you log in. You have ${codesLeft} recovery ${codesLeft === 1 ? "code" : "codes"} left.` : "The admin panel opens once you have set this up."}</p>
      {on ? <Button variant="outline" onClick={() => { setError(""); setOpen(true); }}>New phone or new recovery codes</Button> : <Button href="/admin">Set it up</Button>}
      <Modal open={open} onClose={() => setOpen(false)} label="Set up two-step login again">
        <form method="post" onSubmit={reset} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Set it up again?</h2>
          <p className="text-sm text-soft">Your phone and all recovery codes stop working. The admin panel stays closed until you have finished the new setup.</p>
          <Field label="Your password" name="currentPassword" type="password" required autoComplete="current-password" />
          <Field label="A code from your app, or a recovery code" name="code" required maxLength={50} autoComplete="one-time-code" />
          <ErrorText>{error}</ErrorText>
          <Button type="submit" disabled={busy}>{busy ? "One moment..." : "Continue"}</Button>
        </form>
      </Modal>
    </Card>
  );
}
