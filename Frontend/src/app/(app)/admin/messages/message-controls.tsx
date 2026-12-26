"use client";

import { Button, ErrorText } from "@/components/ui";
import { send } from "@/lib/send";
import type { ContactMessage } from "@/lib/types";
import { useSave } from "../use-save";

export function MessageControls({ message: { id, name, email, done } }: { message: ContactMessage }) {
  const { busy, error, save } = useSave();
  const path = `/admin/messages/${id}`;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <a href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent("Your message to Spikey")}`} className="text-sm font-semibold text-brand-600 hover:underline">Reply by email</a>
        <Button variant="outline" disabled={busy} onClick={() => save(() => send("PATCH", path, { done: !done }))}>{done ? "Mark as new" : "Mark as done"}</Button>
        <Button variant="outline" disabled={busy} onClick={() => confirm(`Delete the message from ${name} for good?`) && save(() => send("DELETE", path))}>Delete</Button>
      </div>
      <ErrorText>{error}</ErrorText>
    </>
  );
}
