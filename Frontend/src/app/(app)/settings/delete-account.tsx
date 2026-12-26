"use client";

import { useState } from "react";
import { Modal } from "@/components/controls";
import { Button, Card, ErrorText, Field } from "@/components/ui";
import { errorText, send } from "@/lib/send";

// A full page load on purpose: it also drops everything cached for the deleted account.
// eslint-disable-next-line @next/next/no-location-assign-relative-destination
const leave = () => location.assign("/");

export function DeleteAccount({ paid, hasPassword }: { paid: boolean; hasPassword: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState("");

  const remove = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await send("DELETE", "/settings/account", Object.fromEntries(new FormData(e.currentTarget)));
      setDeleted(true);
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  return (
    <Card className="flex flex-col items-start gap-4">
      <h2 className="text-lg font-semibold">Delete account</h2>
      <p className="text-[13px]/[19px] text-soft">Deletes your business profile, competitors, agents, alerts and reports for good.{paid && " It also stops your payments."}</p>
      <Button variant="outline" onClick={() => { setError(""); setOpen(true); }} disabled={!hasPassword} className="text-danger-600">Delete my account</Button>
      {!hasPassword && <p className="text-[13px] text-soft">Set a password above first. It protects you from someone else doing this.</p>}
      <Modal open={open} onClose={() => (deleted ? leave() : setOpen(false))} label="Delete account">
        {deleted ? (
          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Your account is deleted</h2>
            <p role="status" className="text-sm text-soft">{paid ? "You will not be charged again. " : ""}You are welcome back at any time.</p>
            <Button onClick={leave}>Go to the home page</Button>
          </div>
        ) : (
          <form method="post" onSubmit={remove} className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Delete your account?</h2>
            <p className="text-sm text-soft">Everything in it is deleted now, and nobody can bring it back. Print or export the reports you want to keep first.</p>
            {paid && <p className="text-sm text-soft">Your payments stop, and you lose the rest of the month you paid for. To use it up first, cancel on the Plans and billing page instead.</p>}
            <Field label="Your password" name="currentPassword" type="password" required autoComplete="current-password" />
            <ErrorText>{error}</ErrorText>
            <Button type="submit" variant="outline" disabled={busy} className="text-danger-600">{busy ? "Deleting..." : "Delete for good"}</Button>
          </form>
        )}
      </Modal>
    </Card>
  );
}
