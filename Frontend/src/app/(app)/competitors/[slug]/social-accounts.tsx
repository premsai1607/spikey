"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, CardTitle, ErrorText, Field } from "@/components/ui";
import { day } from "@/lib/format";
import { errorText, send } from "@/lib/send";
import type { SocialAccount } from "@/lib/types";

const count = new Intl.NumberFormat("en-IN");
const link = "font-medium text-brand-600 hover:underline";

/** The accounts whose followers an agent counts, with the latest numbers. */
export function SocialAccounts({ slug, accounts }: { slug: string; accounts: SocialAccount[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await send("PUT", `/competitors/${slug}/social`, Object.fromEntries(new FormData(e.currentTarget)));
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <CardTitle>Social accounts</CardTitle>
        <p className="text-[13px]/[19px] text-soft">Agents that track social followers count these. Research fills them in when it finds them on the website, so check that they are right.</p>
      </div>
      <form method="post" onSubmit={save} onChange={() => setSaved(false)} className="flex flex-col gap-4">
        <div className="grid items-start gap-4 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          {accounts.map((a) => (
            <div key={a.id} className="flex min-w-0 flex-col gap-2">
              {/* The key shows the cleaned-up name after saving. */}
              <Field key={a.handle} label={a.name} name={a.id} defaultValue={a.handle} placeholder={a.example} maxLength={200} autoComplete="off" autoCapitalize="none" spellCheck={false} />
              <p className="text-[13px]/[19px] text-soft">
                {a.latest ? <><b className="font-semibold text-ink">{count.format(a.latest.count)} {a.unit}</b> on {day(a.latest.readAt)}</> : a.handle ? "Counted at the agent's next check." : "No account yet."}
                {a.first && <span className="block text-muted">{count.format(a.first.count)} on {day(a.first.readAt)}</span>}
                {a.url && <a href={a.url} target="_blank" rel="noopener noreferrer" className={`block ${link}`}>Open on {a.name}</a>}
              </p>
            </div>
          ))}
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap items-center gap-3"><Button type="submit" variant="outline" disabled={busy}>{busy ? "Saving..." : "Save accounts"}</Button><span role="status" className="text-sm text-soft">{saved && "Saved."}</span></div>
      </form>
      {accounts.some((a) => a.id === "youtube") && (
        <p className="text-xs text-muted">YouTube numbers come from YouTube, which rounds them. We keep them for 30 days. <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer" className={link}>YouTube Terms of Service</a>, <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className={link}>Google Privacy Policy</a></p>
      )}
    </Card>
  );
}
