"use client";

import { useState } from "react";
import { Button, ErrorText } from "@/components/ui";
import { errorText, send } from "@/lib/send";
import { Input } from "./auth-form";

const copy = {
  reset: { title: "Set a new password", sub: "You will be logged out on every device.", cta: "Save password", done: "Your new password is saved.", path: "/auth/reset-password", next: ["Log in", "/login"], again: ["Ask for a new link", "/forgot-password"] },
  confirm: { title: "Confirm your email", sub: "Spikey can then email you when a competitor makes a move.", cta: "Confirm my email", done: "Your email is confirmed.", path: "/auth/confirm-email", next: ["Open Spikey", "/dashboard"], again: ["Ask for a new link", "/alerts"] },
};

/** The page behind a link we emailed. The token stands after "#", so it never reaches a server log. */
export function LinkForm({ mode }: { mode: keyof typeof copy }) {
  const c = copy[mode];
  const [state, setState] = useState<"open" | "busy" | "done">("open");
  const [error, setError] = useState("");
  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setState("busy");
    setError("");
    try {
      await send("POST", c.path, { ...fields, token: location.hash.slice(1) });
      // Take the used link out of the address bar and the history.
      history.replaceState(null, "", location.pathname);
      setState("done");
    } catch (err) {
      setError(errorText(err));
      setState("open");
    }
  };
  const [label, href] = state === "done" ? c.next : c.again;
  return (
    <form method="post" onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-4 lg:gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[22px] font-bold tracking-[-0.015em] lg:text-[30px]">{c.title}</h1>
        {state !== "done" && <p className="text-[15px]/[22px] text-soft">{c.sub}</p>}
      </div>
      {state !== "done" && mode === "reset" && <Input label="New password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} placeholder="At least 8 characters" />}
      <ErrorText>{error}</ErrorText>
      {state === "done" ? <p role="status" className="rounded-[10px] bg-success-100 p-3 text-center text-sm font-medium text-success-600">{c.done}</p> : <Button type="submit" disabled={state === "busy"} className="h-12 text-[15px]">{c.cta}</Button>}
      {(state === "done" || error) && <Button href={href} variant="outline" className="h-12 text-[15px]">{label}</Button>}
    </form>
  );
}
