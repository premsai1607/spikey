"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ErrorText } from "@/components/ui";
import { errorText, send } from "@/lib/send";
import { Input } from "../auth-form";

/** The second half of an admin's login, after the password or Google. */
export function CodeForm() {
  const router = useRouter();
  const [recovery, setRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await send("POST", "/auth/two-step", Object.fromEntries(new FormData(e.currentTarget)));
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };
  const link = "font-semibold text-brand-600 hover:underline";
  return (
    <form method="post" onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-4 lg:gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[22px] font-bold tracking-[-0.015em] lg:text-[30px]">Enter your code</h1>
        <p className="text-[15px]/[22px] text-soft">{recovery ? "Type one of the recovery codes you saved. Each one works once." : "Open the authenticator app on your phone and type the 6 digits for Spikey."}</p>
      </div>
      {recovery
        ? <Input key="recovery" label="Recovery code" name="code" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={50} placeholder="ABCD-EFGH-IJKL-MNOP" autoFocus />
        : <Input key="app" label="6-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} placeholder="123456" autoFocus />}
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy} className="h-12 text-[15px]">{busy ? "One moment..." : "Log in"}</Button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" onClick={() => { setError(""); setRecovery(!recovery); }} className={link}>{recovery ? "Use the app instead" : "I do not have my phone"}</button>
        <Link href="/login" className={link}>Back to log in</Link>
      </div>
    </form>
  );
}
