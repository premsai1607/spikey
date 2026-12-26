"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Card, ErrorText, Field, inputClass } from "@/components/ui";
import { errorText, send } from "@/lib/send";

export function ContactForm() {
  const [state, setState] = useState<"open" | "busy" | "sent">("open");
  const [error, setError] = useState("");

  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const message = Object.fromEntries(new FormData(e.currentTarget));
    setState("busy");
    setError("");
    try {
      await send("POST", "/contact", message);
      setState("sent");
    } catch (err) {
      setError(errorText(err));
      setState("open");
    }
  };

  if (state === "sent") {
    return (
      <Card className="flex flex-col items-start gap-3">
        <div role="status" className="flex flex-col gap-1.5"><h2 className="text-lg font-semibold">Your message is sent</h2><p className="text-sm text-soft">We will answer by email.</p></div>
        <Button variant="outline" onClick={() => setState("open")}>Write another message</Button>
      </Card>
    );
  }
  return (
    <Card>
      <form method="post" onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Your name" name="name" required maxLength={100} autoComplete="name" />
        <Field label="Email" name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@company.com" />
        <label className="flex flex-col gap-1.5 text-xs font-medium text-soft">Message<textarea name="text" required maxLength={5000} rows={6} className={`${inputClass} font-normal`} /></label>
        {/* Hidden from people. Programs that fill in every field give themselves away. */}
        <input name="fax" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
        <p className="text-xs/[18px] text-soft">Do not send passwords or card details. Our <Link href="/privacy" className="font-semibold text-brand-600 hover:underline">privacy policy</Link> says how we use your message.</p>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" disabled={state === "busy"} className="py-3.5">{state === "busy" ? "Sending..." : "Send message"}</Button>
      </form>
    </Card>
  );
}
