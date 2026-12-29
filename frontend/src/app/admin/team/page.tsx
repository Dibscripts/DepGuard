"use client";

import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, MailPlus, ShieldCheck, UserPlus, Users, X } from "lucide-react";

import {
  getCurrentIdentity,
  getWorkspaceInvitations,
  getWorkspaceMembers,
  inviteWorkspaceMember,
  removeWorkspaceMember,
  revokeWorkspaceInvitation,
  type DepGuardIdentity,
  type WorkspaceInvitation,
  type WorkspaceMember,
} from "@/lib/api";

export default function TeamPage() {
  const [identity, setIdentity] = useState<DepGuardIdentity | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [invitations, setInvitations] = useState<WorkspaceInvitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const [current, workspaceMembers, workspaceInvitations] = await Promise.all([
        getCurrentIdentity(),
        getWorkspaceMembers(),
        getWorkspaceInvitations(),
      ]);
      setError("");
      setIdentity(current);
      setMembers(workspaceMembers);
      setInvitations(workspaceInvitations);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load workspace members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getCurrentIdentity(), getWorkspaceMembers(), getWorkspaceInvitations()])
      .then(([current, workspaceMembers, workspaceInvitations]) => {
        if (!active) return;
        setIdentity(current);
        setMembers(workspaceMembers);
        setInvitations(workspaceInvitations);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load workspace members.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await inviteWorkspaceMember(inviteEmail.trim());
      setInviteEmail("");
      setNotice(result.kind === "MEMBER_ADDED"
        ? "Existing DepGuard user added to this workspace."
        : "Invitation email sent.");
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to add this member.");
    } finally {
      setSaving(false);
    }
  }

  async function handleInvitationRevoke(invitation: WorkspaceInvitation) {
    if (!window.confirm(`Revoke the invitation sent to ${invitation.email}?`)) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await revokeWorkspaceInvitation(invitation.id);
      setNotice("Workspace invitation revoked.");
      await load();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "Unable to revoke this invitation.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(member: WorkspaceMember) {
    if (!window.confirm(`Remove ${member.display_name ?? member.email ?? member.clerk_user_id} from this workspace?`)) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await removeWorkspaceMember(member.membership_id);
      setNotice("Member removed from this workspace.");
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to remove this member.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      <div>
        <p className="text-sm font-medium text-primary">Workspace access</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Team members</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          People get their own personal workspace when they sign up. Add or invite someone here only when they should also access this managed workspace.
        </p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}

      {identity?.role === "ADMIN" && (
        <form onSubmit={handleInvite} className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserPlus size={19} /></span>
            <div>
              <h3 className="font-semibold text-foreground">Invite by email</h3>
              <p className="mt-1 text-sm leading-6 text-muted">People can sign up and join DepGuard as Members without an invitation. Send an email invitation when you want to invite someone directly.</p>
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
              required
              maxLength={320}
              placeholder="name@company.com"
              aria-label="Email address to invite"
              className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
            />
            <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
              {saving ? <LoaderCircle size={16} className="animate-spin" /> : <MailPlus size={16} />}
              Send invitation
            </button>
          </div>
        </form>
      )}

      {identity?.role === "ADMIN" && (
        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
            <MailPlus size={18} className="text-primary" />
            <h3 className="font-semibold text-foreground">Pending invitations</h3>
          </div>
          {invitations.filter((invitation) => invitation.status === "PENDING").length === 0 ? (
            <p className="px-6 py-8 text-sm text-muted">There are no pending invitations.</p>
          ) : (
            <ul className="divide-y divide-border">
              {invitations.filter((invitation) => invitation.status === "PENDING").map((invitation) => (
                <li key={invitation.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{invitation.email}</p>
                    <p className="mt-1 text-xs text-muted">Expires {new Date(invitation.expires_at).toLocaleDateString()}</p>
                  </div>
                  <button type="button" disabled={saving} onClick={() => void handleInvitationRevoke(invitation)} className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted hover:text-red-600 disabled:opacity-60 sm:self-auto">
                    <X size={15} /> Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
          <Users size={18} className="text-primary" />
          <h3 className="font-semibold text-foreground">Workspace access</h3>
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 px-6 py-12 text-sm text-muted"><LoaderCircle size={17} className="animate-spin" /> Loading members…</div>
        ) : members.length === 0 ? (
          <p className="px-6 py-10 text-sm text-muted">No workspace members were found.</p>
        ) : (
          <ul className="divide-y divide-border">
            {members.map((member) => (
              <li key={member.membership_id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{member.display_name ?? member.email ?? "DepGuard member"}</p>
                  <p className="mt-1 truncate text-xs text-muted">
                    {[member.email, member.clerk_user_id, `Added ${new Date(member.created_at).toLocaleDateString()}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {identity?.role === "ADMIN" ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"><ShieldCheck size={14} /> {member.role === "ADMIN" ? "Admin" : "Member"}</span>
                      <button type="button" disabled={saving} onClick={() => void handleRemove(member)} aria-label={`Remove ${member.display_name ?? member.email ?? member.clerk_user_id}`} className="rounded-lg border border-border p-2 text-muted hover:text-red-600 disabled:opacity-60"><X size={16} /></button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"><ShieldCheck size={14} /> {member.role === "ADMIN" ? "Admin" : "Member"}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {identity?.role !== "ADMIN" && !loading && <p className="text-sm text-muted">Only workspace Admins can add members or change roles.</p>}
    </div>
  );
}
