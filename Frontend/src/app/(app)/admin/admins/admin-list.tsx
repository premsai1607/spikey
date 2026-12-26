"use client";

import { useState } from "react";
import { Modal } from "@/components/controls";
import { Button, Card, CardTitle, ErrorText, Field, inputClass, Tag } from "@/components/ui";
import { send } from "@/lib/send";
import type { AdminAccount } from "@/lib/types";
import { row } from "../parts";
import { useSave } from "../use-save";

const roles = { admin: "Admin", super: "Super admin", none: "No admin access" };
type Role = keyof typeof roles;
const about: [string, string][] = [
  ["Super admin", "Everything: prices, promo codes, deleting accounts, and choosing admins."],
  ["Admin", "Helps customers: sees users and orders, changes plans, suspends accounts, and opens the app as a customer."],
];

/** Also used to add someone: then `email` is empty and can be typed. */
function RoleForm({ email, role, onDone }: { email: string; role: Role; onDone: () => void }) {
  const { busy, error, save } = useSave();
  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await save(() => send("PUT", "/admin/admins", Object.fromEntries(new FormData(e.currentTarget))))) onDone();
  };
  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{email ? "Change admin access" : "Add an admin"}</h2>
      <Field label="Account email" name="email" type="email" required defaultValue={email} readOnly={Boolean(email)} autoComplete="off" />
      {!email && <p className="text-xs text-soft">They need a Spikey account first. Check the address: this person can see your customers.</p>}
      <label className="flex flex-col gap-1.5 text-xs font-medium text-soft">Access
        <select name="role" defaultValue={role} className={`${inputClass} font-normal`}>{Object.entries(roles).filter(([id]) => email || id !== "none").map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
      </label>
      <Field label="Your own password" name="currentPassword" type="password" required autoComplete="current-password" />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
      <p className="text-xs text-soft">They are logged out and have to log in again. New admins set up two-step login before the panel opens. If someone lost both their phone and recovery codes, remove their access and give it again.</p>
    </form>
  );
}

export function AdminList({ admins, myId }: { admins: AdminAccount[]; myId: number }) {
  const [chosen, setChosen] = useState<{ email: string; role: Role } | null>(null);
  const close = () => setChosen(null);
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <Card className="flex flex-col gap-4">
        <CardTitle action={<Button icon="plus" onClick={() => setChosen({ email: "", role: "admin" })}>Add an admin</Button>}>Who has access</CardTitle>
        <ul>
          {admins.map((a) => (
            <li key={a.id} className={row}>
              <div className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5"><span className="truncate font-semibold">{a.name}</span><span className="truncate text-[13px] text-soft">{a.email}</span></div>
              <Tag tone={a.isSuperAdmin ? "accent" : "brand"}>{a.isSuperAdmin ? "Super admin" : "Admin"}</Tag>
              {!a.totpOn && <Tag tone="warning">No two-step login yet</Tag>}
              {a.id === myId ? <Tag>You</Tag> : <Button variant="outline" aria-label={`Change access of ${a.email}`} onClick={() => setChosen({ email: a.email, role: a.isSuperAdmin ? "super" : "admin" })}>Change</Button>}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="flex flex-col gap-3"><CardTitle>What each can do</CardTitle>{about.map(([name, text]) => <p key={name} className="text-[13px]/[19px] text-soft"><b className="block text-ink">{name}</b>{text}</p>)}</Card>
      <Modal open={chosen !== null} onClose={close} label="Admin access">{chosen && <RoleForm {...chosen} onDone={close} />}</Modal>
    </div>
  );
}
