"use client";

import { errorText, send } from "@/lib/send";

/** Shown on the app pages while an admin is inside a customer's account. */
export function ViewingBar({ email }: { email: string }) {
  // A full page load, so that nothing of the customer's stays cached.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  const stop = () => send("POST", "/auth/stop-viewing").then(() => location.assign("/admin/users"), (err) => alert(errorText(err)));
  return (
    <div role="status" className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-danger-100 px-5 py-3 text-sm font-semibold text-danger-600">
      <span>You are viewing {email} as an admin. Changes you make are real.</span>
      <button type="button" onClick={stop} className="rounded-[10px] bg-danger-600 px-3.5 py-2 text-white hover:opacity-90">Back to admin</button>
    </div>
  );
}
