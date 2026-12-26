import Link from "next/link";
import { Suspense } from "react";
import { publicCatalog } from "@/lib/catalog";
import { company } from "@/lib/company";
import { offerText } from "@/lib/offer";
import { Button, Logo } from "@/components/ui";
import { NavLinks } from "./nav-links";

// null = page is not designed yet, so it renders as plain text instead of a dead link
const footer: [string, [string, string | null][]][] = [
  ["Product", [["Features", "/features"], ["Demo", "/#demo"], ["Pricing", "/pricing"], ["AI Agents", "/agents"], ["Reports", "/reports"]]],
  ["Company", [["About", "/about"], ["Blog", null], ["Careers", null], ["Contact", "/contact"]]],
  ["Legal", [["Privacy", "/privacy"], ["Terms", "/terms"], ["Security", "/security"]]],
];

async function OfferBar() {
  const promo = (await publicCatalog())?.promo;
  if (!promo) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 bg-ink px-5 py-2.5 text-center text-sm font-medium text-white">
      <span className="rounded-full bg-accent px-3 py-[5px] text-xs font-bold uppercase text-ink">{promo.label}</span>
      Get {offerText(promo)} with code {promo.code}
      <Link href="/pricing" className="font-semibold text-accent hover:underline">Claim offer</Link>
    </div>
  );
}

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-x-clip">
      <Suspense><OfferBar /></Suspense>
      <nav aria-label="Main" className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-y-4 px-5 py-5 md:px-10 xl:px-20">
        <Link href="/"><Logo /></Link>
        <div className="order-last flex w-full justify-center gap-8 text-[15px] font-medium text-soft md:order-none md:w-auto"><NavLinks /></div>
        <div className="flex items-center gap-2.5 text-[15px] font-semibold">
          <Link href="/login" className="hover:text-brand-600">Log in</Link>
          <Button href="/signup" className="px-[18px] text-[15px]">Start free</Button>
        </div>
      </nav>
      <main>{children}</main>
      <footer className="bg-ink text-white">
        <div className="mx-auto max-w-[1440px] px-5 py-14 md:px-10 xl:px-20">
          <div className="flex flex-wrap justify-between gap-10">
            <div className="flex w-[280px] flex-col gap-2.5">
              <Logo tone="cream" width={131} />
              <p className="text-sm opacity-60">Know your competitors. Act before they do.</p>
            </div>
            {footer.map(([title, links]) => (
              <div key={title} className="flex flex-col gap-2.5 text-sm">
                <h2 className="text-[13px] font-semibold text-accent">{title}</h2>
                {links.map(([label, href]) => href
                  ? <Link key={label} href={href} className="opacity-70 hover:opacity-100">{label}</Link>
                  : <span key={label} className="opacity-70">{label}</span>)}
              </div>
            ))}
          </div>
          <p className="mt-8 text-xs opacity-50">2026 {company.name}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
