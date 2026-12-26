"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [["Features", "/features"], ["Demo", "/#demo"], ["Pricing", "/pricing"]];

export function NavLinks() {
  const path = usePathname();
  return links.map(([label, href]) => (
    <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
      className={`hover:text-brand-600 ${path === href ? "font-semibold text-brand-600" : ""}`}>{label}</Link>
  ));
}
