"use client";

import Link from "next/link";
import { createContext, useContext } from "react";
import type { User } from "@/lib/types";

const UserContext = createContext<User | null>(null);

export function UserProvider({ user, children }: { user: User; children: React.ReactNode }) {
  return <UserContext value={user}>{children}</UserContext>;
}

export const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export function AvatarLink() {
  const user = useContext(UserContext);
  return <Link href="/settings" aria-label="Account settings" className="grid size-10 place-items-center rounded-full bg-brand-100 text-[13px] font-bold text-brand-600 hover:brightness-95">{user && initials(user.name)}</Link>;
}
