"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorText } from "@/components/ui";
import { errorText, send } from "@/lib/send";

/** Saves the step, then goes to the submit button's `value` or else to `next`. With `research`, it starts a full run first. */
export function OnboardingForm({ next, research, children }: { next: string; research?: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const [error, setError] = useState("");

  const save = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = e.nativeEvent.submitter as HTMLButtonElement | null;
    const answers: Record<string, unknown> = {};
    // Chips post a JSON list under "name[]".
    for (const [key, value] of new FormData(e.currentTarget)) answers[key.replace("[]", "")] = key.endsWith("[]") ? JSON.parse(String(value)) : value;
    try {
      await send("PATCH", "/business/answers", answers);
      if (research && !submitter?.value) await send("POST", "/research", { kind: "full" });
      router.push(submitter?.value || next);
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return <form id="onboarding" method="post" onSubmit={save} className="contents">{children}<ErrorText>{error}</ErrorText></form>;
}

/** Submits the step from the page header. The processing page has no form, so there it is a plain link. */
export function ExitButton() {
  const cls = "text-sm font-semibold text-soft hover:text-ink";
  return usePathname().endsWith("/processing")
    ? <Link href="/dashboard" className={cls}>Exit</Link>
    : <button type="submit" form="onboarding" value="/dashboard" className={cls}>Save and exit</button>;
}
