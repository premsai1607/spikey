"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, inputClass } from "@/components/ui";
import { planNames as plans } from "@/lib/offer";
import { errorText, send } from "@/lib/send";
import type { AdminUser } from "@/lib/types";

type Plan = keyof typeof plans;

export function AccountControls({ user, isSuper }: { user: Pick<AdminUser, "id" | "email" | "plan" | "isAdmin" | "suspended">; isSuper: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const save = async (question: string, changes: { plan?: Plan; suspended?: boolean }) => {
    if (!confirm(question)) return;
    setBusy(true);
    try {
      await send("PATCH", `/admin/users/${user.id}`, changes);
      router.refresh();
    } catch (err) {
      alert(errorText(err));
    }
    setBusy(false);
  };
  const setPlan = (plan: Plan) => save(`Move ${user.email} to ${plans[plan]}? Nothing is charged or refunded.${plan === "free" ? " Their add-ons will be removed." : ""}`, { plan });

  return (
    <div className="flex items-center gap-2">
      <select aria-label={`Plan for ${user.email}`} value={user.plan} disabled={busy || (user.isAdmin && !isSuper)} onChange={(e) => setPlan(e.target.value as Plan)} className={`${inputClass} w-28`}>
        {Object.entries(plans).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
      {!user.isAdmin && <Button variant="outline" disabled={busy} aria-label={`${user.suspended ? "Restore" : "Suspend"} ${user.email}`} onClick={() => save(user.suspended ? `Let ${user.email} log in again?` : `Suspend ${user.email}? They are logged out and cannot log in, and their payments are stopped. Their data is kept.`, { suspended: !user.suspended })}>{user.suspended ? "Restore" : "Suspend"}</Button>}
    </div>
  );
}
