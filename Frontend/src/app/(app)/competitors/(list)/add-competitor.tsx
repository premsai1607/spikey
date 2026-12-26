"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/controls";
import { Button, ErrorText, Field } from "@/components/ui";
import { runResearch } from "@/lib/research";
import { errorText, send } from "@/lib/send";

export function AddCompetitor() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Set once the competitor is saved, so that a second try does not add it twice.
  const [added, setAdded] = useState("");

  const add = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const slug = added || (await send<{ slug: string }>("POST", "/competitors", Object.fromEntries(new FormData(e.currentTarget)))).slug;
      setAdded(slug);
      router.refresh();
      await runResearch({ kind: "competitor", slug });
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  return (
    <>
      <Button variant="outline" icon="plus" onClick={() => { setError(""); setAdded(""); setOpen(true); }}>Add competitor</Button>
      <Modal open={open} onClose={() => setOpen(false)} label="Add competitor">
        <form method="post" onSubmit={add} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Add competitor</h2>
          <Field label="Company name" name="name" required maxLength={80} readOnly={Boolean(added)} />
          <Field label="Website" name="site" required placeholder="company.com" readOnly={Boolean(added)} />
          {added && busy && <p role="status" className="text-sm text-soft">Added. We are reading their website, which can take a minute. You can close this window.</p>}
          {added && error && <p className="text-sm text-soft">The competitor was added, but the research did not finish.</p>}
          <ErrorText>{error}</ErrorText>
          <Button type="submit" disabled={busy}>{busy ? "Working..." : added ? "Try the research again" : "Add competitor"}</Button>
        </form>
      </Modal>
    </>
  );
}
