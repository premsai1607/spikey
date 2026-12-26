"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icon";
import { Tag } from "@/components/ui";

const items: { href: string; label: string; icon: IconName; pro?: boolean; tab?: string }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "home", tab: "Home" },
  { href: "/business", label: "My Business", icon: "building", tab: "Business" },
  { href: "/competitors", label: "Competitors", icon: "target", tab: "Rivals" },
  { href: "/insights", label: "AI Insights", icon: "sparkle", tab: "Insights" },
  { href: "/agents", label: "AI Agents", icon: "bot", pro: true },
  { href: "/reports", label: "Reports", icon: "doc", tab: "Reports" },
];
const sideLink = (on: boolean) => `flex h-[46px] shrink-0 items-center justify-center gap-3 rounded-xl text-sm lg:h-[42px] lg:justify-start lg:rounded-[10px] lg:px-3 ${on ? "bg-brand-50 font-semibold text-brand-600" : "font-medium text-soft hover:bg-app"}`;
const tabOrder = ["Home", "Rivals", "Insights", "Reports", "Business"];

/** Only rendered for admins. The Backend checks this again on every request. */
export function AdminLink() {
  const on = usePathname().startsWith("/admin");
  return (
    <Link href="/admin" title="Admin" aria-current={on ? "page" : undefined} className={sideLink(on)}>
      <Icon name="users" size={20} className={on ? "text-icon-active" : "text-icon"} /><span className="sr-only lg:not-sr-only">Admin</span>
    </Link>
  );
}

/** Full sidebar on desktop, icon rail on tablet. */
export function SideNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-2.5 lg:gap-1">
      {items.map(({ href, label, icon, pro }) => {
        const on = path.startsWith(href);
        return (
          <Link key={href} href={href} title={label} aria-current={on ? "page" : undefined}
            className={sideLink(on)}>
            <Icon name={icon} size={20} className={on ? "text-icon-active" : "text-icon"} />
            <span className="sr-only lg:not-sr-only lg:flex-1">{label}</span>
            {pro && <span className="hidden lg:block"><Tag tone="brand">Pro</Tag></span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function TabBar() {
  const path = usePathname();
  const tabs = tabOrder.map((tab) => items.find((i) => i.tab === tab)!);
  return (
    <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-white px-2.5 pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:hidden">
      {tabs.map(({ href, icon, tab }) => {
        const on = path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex w-[66px] flex-col items-center gap-1 py-1 text-[11px] ${on ? "font-semibold text-brand-600" : "font-medium text-muted"}`}>
            <Icon name={icon} size={22} className={on ? "text-icon-active" : "text-icon-muted"} />{tab}
          </Link>
        );
      })}
    </nav>
  );
}
