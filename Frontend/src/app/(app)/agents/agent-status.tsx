"use client";

import { useState } from "react";
import { send } from "@/lib/send";
import { Toggle } from "@/components/controls";

export function AgentStatus({ id, name, active }: { id: number; name: string; active: boolean }) {
  const [on, setOn] = useState(active);
  return <span className={`flex items-center gap-2 text-xs font-medium ${on ? "text-success-600" : "text-muted"}`}><Toggle label={`${name} active`} defaultOn={active} onChange={async (next) => { await send("PATCH", `/agents/${id}`, { active: next }); setOn(next); }} />{on ? "Active" : "Paused"}</span>;
}
