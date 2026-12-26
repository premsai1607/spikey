"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/controls";
import { Button, Card, CardTitle, ErrorText, Field } from "@/components/ui";
import { send } from "@/lib/send";
import { useSave } from "../../use-save";

export function DangerZone({ id, email, suspended, canDelete }: { id: number; email: string; suspended: boolean; canDelete: boolean }) {
  const router = useRouter();
  const view = useSave();
  const removal = useSave();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  const openAccount = async () => {
    if (!confirm(`Open ${email}'s account? This is written to the admin history and lasts up to an hour.`)) return;
    // A full page load, so that nothing from the admin's own account stays cached.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (await view.save(() => send("POST", `/admin/users/${id}/view`))) location.assign("/dashboard");
  };
  const remove = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await removal.save(() => send("DELETE", `/admin/users/${id}`, { email: typed.trim() }))) router.replace("/admin/users");
  };
  return (
    <Card className="flex flex-col gap-3">
      <CardTitle>Account actions</CardTitle>
      <p className="text-[13px]/[19px] text-soft">Open the app as this customer sees it. You cannot spend their money or change their login.</p>
      <Button variant="outline" onClick={openAccount} disabled={view.busy || suspended}>{suspended ? "Restore the account to open it" : "Open as customer"}</Button>
      <ErrorText>{view.error}</ErrorText>
      {canDelete && <><p className="text-[13px]/[19px] text-soft">Deleting removes the account and all its research for good. Payments are stopped first. Orders are kept without a name.</p>
      <Button variant="outline" onClick={() => { setTyped(""); setOpen(true); }} className="text-danger-600">Delete account</Button></>}
      <Modal open={open} onClose={() => setOpen(false)} label="Delete account">
        <form method="post" onSubmit={remove} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Delete this account?</h2>
          <p className="text-sm/[21px] text-soft">This cannot be undone. Type <b className="text-ink">{email}</b> to confirm.</p>
          <Field label="Account email" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" />
          <ErrorText>{removal.error}</ErrorText>
          <Button type="submit" variant="outline" disabled={removal.busy || typed.trim().toLowerCase() !== email} className="text-danger-600">Delete for good</Button>
        </form>
      </Modal>
    </Card>
  );
}
