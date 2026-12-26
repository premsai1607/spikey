import type { Metadata } from "next";
import Link from "next/link";
import { Button, inputClass, PageHeader, Tag } from "@/components/ui";
import { api } from "@/lib/api";
import { day } from "@/lib/format";
import type { AdminUsers, User } from "@/lib/types";
import { Pager } from "../parts";
import { AccountControls } from "./account-controls";

export const metadata: Metadata = { title: "Users" };

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string | string[] }> }) {
  const params = await searchParams;
  const q = [params.q ?? ""].flat()[0].slice(0, 200);
  const page = Math.max(1, Number.parseInt([params.page ?? ""].flat()[0]) || 1);
  const [{ users, total, pages }, me] = await Promise.all([api<AdminUsers>(`/admin/users?${new URLSearchParams({ q, page: String(page) })}`), api<User>("/auth/me")]);
  return (
    <>
      <PageHeader title="Users" sub={`${total} ${total === 1 ? "account" : "accounts"}${q ? ` matching "${q}"` : ""}.`} />
      <form action="/admin/users" className="flex max-w-[480px] gap-2">
        <input key={q} type="search" name="q" defaultValue={q} maxLength={200} aria-label="Search users" placeholder="Name, email or company" className={inputClass} />
        <Button type="submit" variant="outline" icon="search">Search</Button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white" tabIndex={0} role="region" aria-label="Users">
        <table className="w-full min-w-[920px] text-left text-[13px] text-soft">
          <thead className="bg-subtle text-xs text-muted"><tr>{["User", "Company", "Competitors", "AI requests, 24 h", "Joined", "Plan and access"].map((h) => <th key={h} scope="col" className="px-2.5 py-3.5 font-medium first:pl-5">{h}</th>)}</tr></thead>
          <tbody>
            {!users.length && <tr><td colSpan={6} className="p-5">No accounts found.</td></tr>}
            {users.map((u) => (
              <tr key={u.id} className="border-t border-line first:border-0">
                <td className="max-w-[280px] py-3.5 pl-5 pr-2.5"><div className="flex items-center gap-2 text-sm font-semibold text-ink"><Link href={`/admin/users/${u.id}`} className="truncate hover:underline">{u.name}</Link>{u.isAdmin && <Tag tone="brand">Admin</Tag>}{u.suspended && <Tag tone="danger">Suspended</Tag>}</div><div className="truncate">{u.email}</div></td>
                <td className="max-w-[180px] truncate px-2.5">{u.company || "Not added"}</td><td className="px-2.5">{u.competitors}</td><td className="px-2.5">{u.callsToday}</td><td className="whitespace-nowrap px-2.5">{day(u.createdAt)}</td>
                <td className="px-2.5"><AccountControls key={`${u.plan}${u.suspended}`} user={u} isSuper={me.isSuperAdmin} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} link={(n) => `/admin/users?${new URLSearchParams({ q, page: String(n) })}`} />
    </>
  );
}
