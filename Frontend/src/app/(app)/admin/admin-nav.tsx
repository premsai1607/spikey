"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [["Overview", "/admin"], ["Users", "/admin/users"], ["Messages", "/admin/messages"], ["Plans and prices", "/admin/plans"], ["Promo codes", "/admin/promos"], ["Admins", "/admin/admins"], ["History", "/admin/history"]];
const superOnly = ["/admin/plans", "/admin/promos", "/admin/admins"];

export function AdminNav({ isSuper }: { isSuper: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="-mx-5 flex shrink-0 gap-2 overflow-x-auto px-5 py-0.5 md:mx-0 md:px-0">
      {links.filter(([, href]) => isSuper || !superOnly.includes(href)).map(([label, href]) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`shrink-0 rounded-full border px-4 py-[9px] text-sm/[17px] font-semibold ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-soft hover:border-line-strong"}`}>{label}</Link>;
      })}
    </nav>
  );
}
