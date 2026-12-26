"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Tabs } from "@/components/controls";
import { Button, Card, CardTitle, ErrorText, Field, PageHeader, Tag } from "@/components/ui";
import { initials } from "@/components/user";
import { DeleteAccount } from "./delete-account";
import { TwoStepCard } from "./two-step-card";
import { errorText, send } from "@/lib/send";
import type { User } from "@/lib/types";

export function SettingsView({ user, members, percentOff }: { user: User; members: { name: string; role: string }[]; percentOff?: number }) {
  const router = useRouter();
  const [tab, setTab] = useState("Profile");
  const [email, setEmail] = useState(user.email);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const run = async (work: Promise<unknown>, then: () => void) => {
    setError("");
    try {
      await work;
      then();
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
  };
  const save = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    run(send("PATCH", "/settings/profile", Object.fromEntries(new FormData(e.currentTarget))), () => setSaved(true));
  };
  const changePassword = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setPasswordSaved(false);
    run(send("POST", "/settings/password", Object.fromEntries(new FormData(form))), () => { form.reset(); setPasswordSaved(true); });
  };
  // Profile is the tab drawn in Figma and shows everything; the others narrow to their own card.
  const show = (card: string) => tab === "Profile" || tab === card;
  return (
    <>
      <PageHeader title="Settings" sub="Manage your account, team and billing.">{tab === "Profile" && <Button type="submit" form="profile">{saved ? "Saved" : "Save changes"}</Button>}</PageHeader>
      {user.isAdmin && <Button variant="outline" icon="users" href="/admin" className="md:hidden">Admin panel</Button>}
      <Tabs active={tab} onChange={setTab} items={["Profile", "Team", "Billing", "Integrations"].map((label) => ({ label }))} />
      <div className={`grid items-start gap-4 ${tab === "Profile" ? "xl:grid-cols-[minmax(0,1fr)_330px]" : "max-w-[782px]"}`}>
        <div className="flex flex-col gap-4 empty:hidden">
          {tab === "Profile" && (
            <Card>
              <form id="profile" method="post" onSubmit={save} onChange={() => setSaved(false)} className="flex flex-col gap-4">
                <h2 className="text-lg font-semibold">Profile</h2>
                <span className="grid size-16 place-items-center rounded-full bg-brand-100 text-xl font-bold text-brand-600">{initials(user.name)}</span>
                <div className="grid gap-x-3 gap-y-4 md:grid-cols-2">
                  <Field label="Full name" name="name" required defaultValue={user.name} autoComplete="name" /><Field label="Email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                  <Field label="Company" name="company" required defaultValue={user.company} autoComplete="organization" /><Field label="Website" name="website" defaultValue={user.website} />
                  {email.trim().toLowerCase() !== user.email && <Field label="Current password, to change your email" name="currentPassword" type="password" required autoComplete="current-password" />}
                </div>
              </form>
            </Card>
          )}
          {tab === "Profile" && !user.hasPassword && (
            <Card className="flex flex-col items-start gap-4">
              <h2 className="text-lg font-semibold">Password</h2>
              <p className="text-[13px]/[19px] text-soft">You log in with Google, so you have no password. You need one to change your email or delete your account. Setting it logs you out on every device.</p>
              <Button variant="outline" onClick={() => run(send("POST", "/auth/forgot-password", { email: user.email }), () => setPasswordSaved(true))}>Email me a link to set one</Button>
              <p role="status" className="text-[13px] text-soft">{passwordSaved && `Sent to ${user.email}. The link works for 30 minutes.`}</p>
            </Card>
          )}
          {tab === "Profile" && user.hasPassword && (
            <Card>
              <form method="post" onSubmit={changePassword} className="flex flex-col items-start gap-4">
                <h2 className="text-lg font-semibold">Password</h2>
                <div className="grid w-full gap-x-3 gap-y-4 md:grid-cols-2">
                  <Field label="Current password" name="currentPassword" type="password" required autoComplete="current-password" /><Field label="New password, at least 8 characters" name="newPassword" type="password" required minLength={8} maxLength={200} autoComplete="new-password" />
                </div>
                <Button type="submit" variant="outline">Change password</Button>
                <p role="status" className="text-[13px] text-soft">{passwordSaved ? "Password changed. Your other devices are logged out." : "Changing it logs out your other devices."}</p>
              </form>
            </Card>
          )}
          {tab === "Profile" && user.isAdmin && <TwoStepCard on={user.twoStep} codesLeft={user.recoveryCodesLeft} />}
          {tab === "Profile" && !user.isAdmin && <DeleteAccount paid={user.plan !== "free"} hasPassword={user.hasPassword} />}
          {show("Team") && (
            <Card>
              <h2 className="pb-2.5 text-lg font-semibold">Team members</h2>
              <ul>{members.map(({ name, role }) => <li key={name} className="flex items-center gap-3 border-t border-line py-3 text-sm font-semibold"><span aria-hidden className="grid size-9 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-600">{initials(name)}</span><span className="flex-1">{name}</span><Tag>{role}</Tag></li>)}</ul>
            </Card>
          )}
          {tab === "Integrations" && <Card className="text-sm text-soft">No integrations connected yet.</Card>}
        </div>
        <div className="flex flex-col gap-4 empty:hidden">
          {show("Billing") && <Card className="flex flex-col gap-2.5"><CardTitle>Current plan</CardTitle><div className="flex items-center justify-between"><b className="text-2xl capitalize">{user.plan}</b><Tag>Active</Tag></div>{user.plan === "free" && <><p className="text-[13px]/[19px] text-soft">Upgrade to unlock agents and more competitors.</p><Button variant="block" href="/billing">{percentOff ? `Upgrade with ${percentOff}% off` : "Upgrade"}</Button></>}{user.plan !== "free" && <Button variant="outline" href="/billing">Change or cancel</Button>}</Card>}
        </div>
      </div>
      <ErrorText>{error}</ErrorText>
      <button type="button" onClick={() => run(send("POST", "/auth/logout"), () => router.push("/login"))} className="self-start text-sm font-semibold text-soft hover:text-ink">Log out</button>
    </>
  );
}
