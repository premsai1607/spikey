"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { errorText, send } from "@/lib/send";

export function PauseButton({ id, active }: { id: string; active: boolean }) {
  const router = useRouter();
  const toggle = () => send("PATCH", `/agents/${id}`, { active: !active }).then(() => router.refresh(), (err) => alert(errorText(err)));
  return <Button variant="outline" icon={active ? "pause" : "play"} onClick={toggle}>{active ? "Pause" : "Resume"}</Button>;
}
