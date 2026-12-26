"use client";

import { useRouter } from "next/navigation";
import qrcode from "qrcode-generator";
import { useState } from "react";
import { Button, Card, ErrorText, Field, PageHeader } from "@/components/ui";
import { errorText, send } from "@/lib/send";

function Qr({ text }: { text: string }) {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  const dark = Array.from({ length: size * size }, (_, i) => [i % size, Math.floor(i / size)]).filter(([x, y]) => code.isDark(y, x));
  // Four empty squares around it, which cameras need.
  return <svg role="img" aria-label="QR code for your authenticator app" viewBox={`-4 -4 ${size + 8} ${size + 8}`} shapeRendering="crispEdges" className="size-[200px] shrink-0 rounded-xl border border-line bg-white"><path d={dark.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("")} /></svg>;
}

/** Shown instead of the admin pages until the admin has two-step login. */
export function TwoStepSetup({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const [key, setKey] = useState<{ secret: string; link: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      if (key) setCodes((await send<{ recoveryCodes: string[] }>("POST", "/settings/two-step/confirm", fields)).recoveryCodes);
      else setKey(await send("POST", "/settings/two-step", fields));
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Set up two-step login" sub="Admins can see customers' data, so a password alone is not enough here." />
      <Card className="max-w-[640px]">
        {codes ? (
          <div className="flex flex-col items-start gap-4">
            <h2 className="text-lg font-semibold">Save your recovery codes</h2>
            <p className="text-sm text-soft">Two-step login is on. If you lose your phone, one of these codes lets you in. Each works once. Keep them somewhere safe, such as a password manager. We cannot show them again.</p>
            <ul className="grid w-full gap-x-6 gap-y-2 rounded-xl bg-app p-4 font-mono text-sm sm:grid-cols-2">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
            <Button onClick={() => router.refresh()}>I saved them, open the admin panel</Button>
          </div>
        ) : key ? (
          <form key="code" method="post" onSubmit={submit} className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Add Spikey to your app</h2>
            <div className="flex flex-col gap-4 sm:flex-row">
              <Qr text={key.link} />
              <div className="flex min-w-0 flex-col gap-2.5 text-sm text-soft">
                <p>Scan this with the authenticator app on your phone.</p>
                <p>Setting this up on that phone? <a href={key.link} className="font-semibold text-brand-600 hover:underline">Open the app</a>, or type this key into it:</p>
                <code className="rounded-lg bg-app p-2.5 text-[13px] break-all text-ink">{key.secret.match(/.{4}/g)!.join(" ")}</code>
              </div>
            </div>
            <Field label="The 6-digit code the app shows now" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} />
            <ErrorText>{error}</ErrorText>
            <Button type="submit" disabled={busy}>{busy ? "Checking..." : "Turn on two-step login"}</Button>
            <p className="text-xs text-soft">Your other devices are logged out.</p>
          </form>
        ) : hasPassword ? (
          <form key="password" method="post" onSubmit={submit} className="flex flex-col gap-4">
            <p className="text-sm text-soft">You need an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator. From then on, you type a code from it each time you log in.</p>
            <Field label="Your password" name="currentPassword" type="password" required autoComplete="current-password" />
            <ErrorText>{error}</ErrorText>
            <Button type="submit" disabled={busy}>{busy ? "One moment..." : "Start"}</Button>
          </form>
        ) : (
          <div className="flex flex-col items-start gap-4"><p className="text-sm text-soft">You log in with Google and have no Spikey password. Set one in Settings first, then come back here.</p><Button href="/settings">Open Settings</Button></div>
        )}
      </Card>
    </>
  );
}
