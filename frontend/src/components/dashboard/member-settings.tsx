"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, LockKeyhole, Share2 } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { getPersonalWorkspaceAdminAccess, setPersonalWorkspaceAdminAccess } from "@/lib/api";

export function MemberSettings({ workspaceId, isWorkspaceOwner }: { workspaceId: number; isWorkspaceOwner: boolean }) {
  const { theme, setTheme } = useTheme();
  const [sharedWithAdmin, setSharedWithAdmin] = useState(false);
  const [sharingLoading, setSharingLoading] = useState(isWorkspaceOwner);
  const [sharingSaving, setSharingSaving] = useState(false);
  const [sharingError, setSharingError] = useState<string | null>(null);

  useEffect(() => {
    if (!isWorkspaceOwner) {
      return;
    }
    let active = true;
    getPersonalWorkspaceAdminAccess()
      .then((shared) => { if (active) setSharedWithAdmin(shared); })
      .catch((error: unknown) => { if (active) setSharingError(error instanceof Error ? error.message : "Unable to load workspace access."); })
      .finally(() => { if (active) setSharingLoading(false); });
    return () => { active = false; };
  }, [isWorkspaceOwner, workspaceId]);

  async function toggleAdminAccess() {
    if (!isWorkspaceOwner || sharingSaving) return;
    const nextValue = !sharedWithAdmin;
    if (nextValue && !window.confirm("Share this personal workspace with the DepGuard Admin? They will be able to view and manage its projects, scans, settings, and team. You can revoke access here at any time.")) return;
    setSharingSaving(true);
    setSharingError(null);
    try {
      setSharedWithAdmin(await setPersonalWorkspaceAdminAccess(nextValue));
    } catch (error) {
      setSharingError(error instanceof Error ? error.message : "Unable to update workspace access.");
    } finally {
      setSharingSaving(false);
    }
  }

  return <div className="mx-auto max-w-3xl space-y-7">
    <div><p className="text-sm font-medium text-primary">Personal preferences</p><h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Settings</h2><p className="mt-2 text-sm leading-6 text-muted">Manage your appearance preference and Clerk account details.</p></div>
    <section className="rounded-2xl border border-border bg-surface p-6"><h3 className="font-semibold text-foreground">Appearance</h3><p className="mt-1 text-sm text-muted">Choose how DepGuard looks for you on this device.</p><label htmlFor="member-theme" className="mt-5 block text-sm font-medium text-foreground">Theme</label><select id="member-theme" value={theme} onChange={(event) => setTheme(event.target.value as "light" | "dark" | "system")} className="mt-2 w-full max-w-sm rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></section>
    <section className="rounded-2xl border border-border bg-surface p-6"><h3 className="font-semibold text-foreground">Account and security</h3><p className="mt-1 text-sm leading-6 text-muted">Use the account button in the top bar to update your Clerk profile, sign-in methods, and sign out.</p></section>
    {isWorkspaceOwner && <section className="rounded-2xl border border-border bg-surface p-6"><div className="flex items-start gap-3"><span className="rounded-lg bg-primary/10 p-2 text-primary"><Share2 size={18} /></span><div><h3 className="font-semibold text-foreground">Personal workspace access</h3><p className="mt-1 text-sm leading-6 text-muted">Your personal workspace is private. Share it only when you want the DepGuard Admin to help manage its projects, scans, settings, and team. You can revoke access at any time.</p></div></div>{sharingError && <p role="alert" className="mt-4 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">{sharingError}</p>}<div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4"><div className="flex items-center gap-2 text-sm text-foreground">{sharedWithAdmin ? <Share2 size={16} className="text-primary" /> : <LockKeyhole size={16} className="text-muted" />}<span>{sharingLoading ? "Checking access…" : sharedWithAdmin ? "Shared with the DepGuard Admin" : "Private from the DepGuard Admin"}</span></div><button type="button" disabled={sharingLoading || sharingSaving} onClick={() => void toggleAdminAccess()} className={`inline-flex min-w-36 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${sharedWithAdmin ? "border border-border text-foreground" : "bg-primary text-white"}`}>{sharingSaving ? <LoaderCircle size={15} className="animate-spin" /> : null}{sharedWithAdmin ? "Revoke access" : "Share workspace"}</button></div></section>}
  </div>;
}
