"use client";

import { useRouter } from "next/navigation";
import { errorText, send } from "@/lib/send";
import { Button } from "./ui";

export function RemoveButton({ path, next, question, children }: { path: string; next: string; question: string; children: string }) {
  const router = useRouter();
  const remove = async () => {
    if (!confirm(question)) return;
    try {
      await send("DELETE", path);
      router.push(next);
      router.refresh();
    } catch (err) {
      alert(errorText(err));
    }
  };
  return <Button variant="outline" onClick={remove}>{children}</Button>;
}
