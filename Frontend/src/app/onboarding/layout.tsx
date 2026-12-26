import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui";
import { ExitButton } from "./form";

export const metadata: Metadata = { title: "Set up your business" };

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-12">
      <header className="flex items-center justify-between px-5 py-6 md:px-12">
        <Link href="/"><Logo /></Link>
        <Suspense><ExitButton /></Suspense>
      </header>
      <main className="px-5">{children}</main>
    </div>
  );
}
