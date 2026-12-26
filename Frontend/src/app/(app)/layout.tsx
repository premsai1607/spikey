import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { Button, Eyebrow, Logo } from "@/components/ui";
import { ViewingBar } from "@/components/viewing-bar";
import { UserProvider } from "@/components/user";
import { api } from "@/lib/api";
import { proPromo } from "@/lib/offer";
import type { Billing, Catalog, Me, User } from "@/lib/types";
import { AdminLink, SideNav, TabBar } from "./nav";

/** Sends visitors without a session to /login, through api(). */
async function SignedIn({ children }: { children: React.ReactNode }) {
  const user = await api<Me>("/auth/me");
  return <UserProvider user={user}>{user.viewedBy && <ViewingBar email={user.email} />}{children}</UserProvider>;
}

async function AdminNav() {
  return (await api<User>("/auth/me")).isAdmin && <AdminLink />;
}

async function Upgrade() {
  const [catalog, billing] = await Promise.all([api<Catalog>("/catalog"), api<Billing>("/billing")]);
  if (billing.plan !== "free") return null;
  const promo = billing.canUsePromo ? proPromo(catalog) : null;
  const { competitors, agents } = catalog.plans.find((p) => p.id === "pro")!;
  return (
    <>
      <Link href="/billing" className="grid h-[54px] shrink-0 place-content-center rounded-xl bg-accent text-center text-sm font-bold lg:hidden">{promo ? <>{promo.percent}%<span className="text-[9px]">OFF</span></> : "Pro"}</Link>
      <div className="hidden flex-col gap-2.5 rounded-[14px] bg-ink p-4 text-white lg:flex">
        {promo && <Eyebrow>{promo.label.toUpperCase()}</Eyebrow>}
        <p className="text-xl font-bold tracking-[-0.01em]">{promo ? `${promo.percent}% off Pro` : "Go further with Pro"}</p>
        <p className="text-xs/[17px] opacity-70">Track {competitors ?? "unlimited"} competitors and unlock {agents} AI agents.</p>
        <Button href="/billing" variant="block" className="rounded-[9px] py-[9px] text-[13px]">Upgrade now</Button>
      </div>
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex">
      <aside className="no-print sticky top-0 hidden h-dvh w-[76px] shrink-0 flex-col gap-7 overflow-y-auto border-r border-line bg-white px-[15px] py-6 md:flex lg:w-[248px] lg:px-5">
        <Link href="/dashboard" aria-label="Spikey dashboard">
          <span className="mx-auto grid size-[38px] place-items-center rounded-[10px] bg-brand-600 text-white lg:hidden"><Icon name="bolt" size={20} /></span>
          <span className="hidden lg:block"><Logo /></span>
        </Link>
        <Suspense><SideNav /></Suspense>
        <Suspense><AdminNav /></Suspense>
        <div className="mt-auto"><Suspense><Upgrade /></Suspense></div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-5 p-5 pb-28 md:p-7 lg:gap-6 lg:p-8">
        <Suspense fallback={<p role="status" className="text-sm text-muted">Loading...</p>}><SignedIn>{children}</SignedIn></Suspense>
      </main>
      <Suspense><TabBar /></Suspense>
    </div>
  );
}
