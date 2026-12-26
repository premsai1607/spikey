"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Button, ErrorText } from "@/components/ui";
import { errorText, send } from "@/lib/send";

const copy = {
  login: { title: "Welcome back", sub: "Log in to see what your competitors have been up to.", cta: "Log in", foot: "New to Spikey?", link: "Create a free account", href: "/signup", next: "/dashboard", path: "/auth/login" },
  signup: { title: "Create your free account", sub: "Start with the Free plan. No credit card needed.", cta: "Create free account", foot: "Already have an account?", link: "Log in", href: "/login", next: "/onboarding/website", path: "/auth/signup" },
  forgot: { title: "Reset your password", sub: "Enter your email and we will send you a link to set a new password.", cta: "Send reset link", foot: "Remembered it?", link: "Back to log in", href: "/login", next: null, path: "/auth/forgot-password" },
};

export function Input({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-soft">
      {label}
      <input required {...props} className="h-12 w-full rounded-[10px] border border-line-strong bg-white px-3.5 text-[15px] font-normal text-ink placeholder:text-muted" />
    </label>
  );
}

/** Google's rules: this logo in these colours, on white. */
const googleLogo = (
  <svg aria-hidden width="20" height="20" viewBox="0 0 48 48">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/** Why Google login did not work. The Backend puts the key after "#" in the address. */
const googleErrors: Record<string, string> = {
  "#google-off": "Google sign-in is not set up yet. Use your email instead.",
  "#google-failed": "Google sign-in did not work. Please try again, or use your email.",
  "#google-email": "This email already has an account that is not linked to this Google account. Log in with your password.",
  "#google-suspended": "This account is suspended. Please contact support.",
};
const onHash = (tell: () => void) => {
  addEventListener("hashchange", tell);
  return () => removeEventListener("hashchange", tell);
};

export function AuthForm({ mode }: { mode: keyof typeof copy }) {
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const c = copy[mode];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const googleError = useSyncExternalStore(onHash, () => googleErrors[location.hash] ?? "", () => "");

  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { remember, ...fields } = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const reply = await send<{ twoStep?: boolean; id?: number } | null>("POST", c.path, { ...fields, remember: remember === "on" });
      if (c.next) {
        // Without an id we are not logged in yet: the code is still missing.
        router.push(reply?.twoStep && !reply.id ? "/two-step" : c.next);
        router.refresh();
      } else setSent(true);
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  };

  return (
    <form method="post" onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-4 lg:gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[22px] font-bold tracking-[-0.015em] lg:text-[30px]">{c.title}</h1>
        <p className={`text-[15px]/[22px] text-soft ${mode === "login" ? "hidden lg:block" : ""}`}>{c.sub}</p>
      </div>
      {mode !== "forgot" && (
        <>
          {/* A plain link: this leaves the app, so Next.js must not load it in advance. */}
          <a href="/api/auth/google" className="flex h-12 items-center justify-center gap-2.5 rounded-[10px] border border-[#747775] bg-white text-[15px] font-medium text-[#1f1f1f] transition hover:bg-[#f8f9fa]">{googleLogo}Continue with Google</a>
          <div className="hidden items-center gap-3 text-[13px] text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line lg:flex">or with email</div>
        </>
      )}
      <div className="flex flex-col gap-4">
        {mode === "signup" && <Input label="Full name" name="name" autoComplete="name" placeholder="Priya Sharma" />}
        <Input label="Work email" name="email" type="email" autoComplete="email" placeholder="you@company.com" />
        {mode === "login" && <Input label="Password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" />}
        {mode === "signup" && <Input label="Password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" />}
      </div>
      {mode === "login" && (
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-soft"><input type="checkbox" name="remember" className="size-[18px] accent-brand-600" />Remember me</label>
          <Link href="/forgot-password" className="font-semibold text-brand-600 hover:underline">Forgot password?</Link>
        </div>
      )}
      <ErrorText>{error || (busy ? "" : googleError)}</ErrorText>
      <Button type="submit" disabled={busy} className="h-12 text-[15px]">{c.cta}</Button>
      {mode !== "forgot" && <p className="text-center text-[13px]/[19px] text-soft">{mode === "signup" ? "By creating an account" : "If you are new, Continue with Google creates an account, and"} you agree to our <Link href="/terms" target="_blank" className="font-semibold text-brand-600 hover:underline">terms</Link> and <Link href="/privacy" target="_blank" className="font-semibold text-brand-600 hover:underline">privacy policy</Link>.</p>}
      {sent && <p role="status" className="rounded-[10px] bg-success-100 p-3 text-center text-sm font-medium text-success-600">If an account uses this email, a reset link is on its way. It works for 30 minutes.</p>}
      <p className="flex justify-center gap-1.5 text-sm text-soft">{c.foot}<Link href={c.href} className="font-semibold text-brand-600 hover:underline">{c.link}</Link></p>
    </form>
  );
}
