"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Building2, Clock3, LoaderCircle, Plus, RefreshCw, RotateCcw, ShieldAlert, Trash2 } from "lucide-react";
import {
  archiveWorkspace,
  createManagedWorkspace,
  getCurrentIdentity,
  getArchivedWorkspaces,
  getManagedWorkspaces,
  getTrashedWorkspaces,
  getWorkspaceDeletionHistory,
  permanentlyDeleteWorkspace,
  restoreWorkspace,
  setAdminWorkspace,
  trashWorkspace,
  unarchiveWorkspace,
  type ManagedWorkspaceOption,
  type WorkspaceDeletionRecord,
} from "@/lib/api";

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function ownerLabel(workspace: ManagedWorkspaceOption) {
  if (!workspace.is_personal) return "Managed by DepGuard Admin";
  return `Owned by ${workspace.owner_name ?? workspace.owner_email ?? workspace.owner_clerk_user_id ?? "account owner"}`;
}

function OwnerDetails({ workspace }: { workspace: ManagedWorkspaceOption }) {
  return (
    <div className="min-w-0">
      <p className="truncate font-medium text-foreground">{workspace.workspace_name}</p>
      <p className="mt-1 text-xs text-muted">
        {ownerLabel(workspace)} · {workspace.member_count} member{workspace.member_count === 1 ? "" : "s"}
      </p>
      {workspace.is_personal && <p className="mt-1 text-xs text-muted">{workspace.can_delete ? "Owned by the Admin" : workspace.can_access ? "Owner has shared access with the Admin" : "Private to owner"}</p>}
      {(workspace.owner_email || workspace.owner_clerk_user_id) && (
        <p className="mt-1 truncate text-xs text-muted" title={workspace.owner_clerk_user_id ?? undefined}>
          {[workspace.owner_email, workspace.owner_clerk_user_id].filter(Boolean).join(" · ")}
        </p>
      )}
    </div>
  );
}

export default function AdminWorkspacesPage() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<ManagedWorkspaceOption[]>([]);
  const [archived, setArchived] = useState<ManagedWorkspaceOption[]>([]);
  const [trash, setTrash] = useState<ManagedWorkspaceOption[]>([]);
  const [deletionHistory, setDeletionHistory] = useState<WorkspaceDeletionRecord[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const [activeItems, archivedItems, trashItems, historyItems] = await Promise.all([
        getManagedWorkspaces(),
        getArchivedWorkspaces(),
        getTrashedWorkspaces(),
        getWorkspaceDeletionHistory(),
      ]);
      setWorkspaces(activeItems);
      setArchived(archivedItems);
      setTrash(trashItems);
      setDeletionHistory(historyItems);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load workspace records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      getManagedWorkspaces(),
      getArchivedWorkspaces(),
      getTrashedWorkspaces(),
      getWorkspaceDeletionHistory(),
    ])
      .then(([activeItems, archivedItems, trashItems, historyItems]) => {
        if (!active) return;
        setWorkspaces(activeItems);
        setArchived(archivedItems);
        setTrash(trashItems);
        setDeletionHistory(historyItems);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load workspace records.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const workspace = await createManagedWorkspace(cleanName, description);
      setName("");
      setDescription("");
      await setAdminWorkspace(workspace.workspace_id);
      router.push("/admin");
      router.refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create workspace.");
    } finally {
      setSaving(false);
    }
  }

  async function runAction(action: () => Promise<void>, successMessage: string) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successMessage);
      await refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to update this workspace.");
    } finally {
      setSaving(false);
    }
  }

  async function removeWorkspaceFromActiveSelection(
    workspace: ManagedWorkspaceOption,
    action: () => Promise<void>,
    successMessage: string,
  ) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const identity = await getCurrentIdentity();
      const activeWorkspaceIdBeforeAction = identity.active_workspace_id;
      await action();
      setNotice(successMessage);
      await refresh();

      // A workspace already in Trash is no longer returned as active by /auth/me,
      // even when the browser still has its old workspace cookie. Recover in that
      // case too, and preserve the current selection when it is still accessible.
      const remainingWorkspaces = await getManagedWorkspaces();
      const activeWorkspaceStillAvailable = activeWorkspaceIdBeforeAction !== null
        && remainingWorkspaces.some((item) => item.workspace_id === activeWorkspaceIdBeforeAction && item.can_access);
      const deletingCurrentOrStaleWorkspace = activeWorkspaceIdBeforeAction === workspace.workspace_id
        || activeWorkspaceIdBeforeAction === null
        || !activeWorkspaceStillAvailable;

      if (deletingCurrentOrStaleWorkspace) {
        // Force a document navigation so the server revalidates the cookie and
        // displays the workspace chooser instead of keeping the deleted shell alive.
        window.location.assign(new URL("/workspace", window.location.origin).toString());
      }
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to update this workspace.");
    } finally {
      setSaving(false);
    }
  }

  function moveToTrash(workspace: ManagedWorkspaceOption) {
    if (!window.confirm(`Move “${workspace.workspace_name}” to Trash? Members will lose access. Its data can be restored for 30 days.`)) return;
    void removeWorkspaceFromActiveSelection(workspace, () => trashWorkspace(workspace.workspace_id), `“${workspace.workspace_name}” is in Trash for 30 days.`);
  }

  function moveActiveWorkspaceToTrash(workspace: ManagedWorkspaceOption) {
    if (!window.confirm(`Move “${workspace.workspace_name}” to Trash? It will immediately become inaccessible, and its data can be restored for 30 days.`)) return;
    // Older deployed API instances require a workspace to be archived before
    // it can be trashed. Keep the active-row Delete action self-contained by
    // performing both lifecycle transitions in sequence.
    void removeWorkspaceFromActiveSelection(workspace, async () => {
      await archiveWorkspace(workspace.workspace_id);
      await trashWorkspace(workspace.workspace_id);
    }, `“${workspace.workspace_name}” is in Trash for 30 days.`);
  }

  function permanentlyDelete(workspace: ManagedWorkspaceOption) {
    const typedName = window.prompt(
      `This permanently deletes “${workspace.workspace_name}” and all its projects, scans, findings, settings, memberships, and workspace audit history. Type the workspace name to confirm.`,
    );
    if (typedName === null) return;
    if (typedName !== workspace.workspace_name) {
      setError("The workspace name did not match. Nothing was deleted.");
      return;
    }
    void removeWorkspaceFromActiveSelection(
      workspace,
      () => permanentlyDeleteWorkspace(workspace.workspace_id, typedName),
      `“${workspace.workspace_name}” and its data were permanently deleted.`,
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="text-sm font-medium text-primary">Admin Console</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Workspaces</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Create and manage workspaces. Archiving makes a workspace read-only. Moving it to Trash starts a 30-day recovery period before permanent deletion is available.</p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-success/30 bg-success/5 p-4 text-sm text-success">{notice}</p>}

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Plus size={19} /></span>
          <div><h3 className="font-semibold text-foreground">Create a managed workspace</h3><p className="mt-1 text-sm text-muted">It stays separate from Members’ personal workspaces.</p></div>
        </div>
        <form onSubmit={submit} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
          <input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Workspace name" aria-label="Workspace name" className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary" />
          <input maxLength={4000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Description (optional)" aria-label="Workspace description" className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary" />
          <button type="submit" disabled={saving || !name.trim()} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={16} />} Create
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div><h3 className="font-semibold text-foreground">Active workspaces</h3><p className="mt-1 text-xs text-muted">Member personal workspaces stay private unless their owner shares access. Only owners can delete personal workspaces.</p></div>
          <button type="button" onClick={() => void refresh()} disabled={loading || saving} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground disabled:opacity-50"><RefreshCw size={14} /> Refresh</button>
        </div>
        {loading ? <p className="flex items-center justify-center gap-2 p-8 text-sm text-muted"><LoaderCircle size={16} className="animate-spin" /> Loading workspaces…</p> : workspaces.length === 0 ? <p className="p-8 text-sm text-muted">No active workspaces were found.</p> : (
          <ul className="divide-y divide-border">
            {workspaces.map((workspace) => (
              <li key={workspace.workspace_id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="flex min-w-0 items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Building2 size={17} /></span><OwnerDetails workspace={workspace} /></div>
                <div className="flex flex-wrap items-center gap-2">
                  {(workspace.can_access ?? workspace.can_delete) ? <button type="button" disabled={saving} onClick={() => void (async () => { try { setSaving(true); await setAdminWorkspace(workspace.workspace_id); router.push("/admin"); router.refresh(); } catch (openError) { setError(openError instanceof Error ? openError.message : "Unable to open workspace."); } finally { setSaving(false); } })()} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-secondary disabled:opacity-50">Manage</button> : <span className="px-2 text-xs text-muted">Private to owner</span>}
                  {workspace.can_delete ? <><button type="button" disabled={saving} onClick={() => void runAction(() => archiveWorkspace(workspace.workspace_id), `“${workspace.workspace_name}” was archived.`)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-surface-secondary disabled:opacity-50"><Archive size={14} /> Archive</button><button type="button" disabled={saving} onClick={() => moveActiveWorkspaceToTrash(workspace)} className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 px-3 py-2 text-xs font-semibold text-danger hover:bg-danger/5 disabled:opacity-50"><Trash2 size={14} /> Delete</button></> : <span className="px-2 text-xs text-muted">Owner controls deletion</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4"><Archive size={17} className="text-primary" /><div><h3 className="font-semibold text-foreground">Archived workspaces</h3><p className="mt-1 text-xs text-muted">Archived workspaces are read-only and unavailable to Members.</p></div></div>
        {archived.length === 0 ? <p className="p-6 text-sm text-muted">No archived workspaces.</p> : <ul className="divide-y divide-border">{archived.map((workspace) => <li key={workspace.workspace_id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"><div className="min-w-0"><OwnerDetails workspace={workspace} /><p className="mt-2 text-xs text-muted">Archived {formatDate(workspace.archived_at)}</p></div><div className="flex flex-wrap gap-2"><button type="button" disabled={saving || !workspace.can_delete} onClick={() => void runAction(() => unarchiveWorkspace(workspace.workspace_id), `“${workspace.workspace_name}” is active again.`)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground disabled:opacity-50"><RotateCcw size={14} /> Unarchive</button>{workspace.can_delete && <button type="button" disabled={saving} onClick={() => moveToTrash(workspace)} className="inline-flex items-center gap-1.5 rounded-lg bg-danger px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Trash2 size={14} /> Delete workspace</button>}</div></li>)}</ul>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4"><Trash2 size={17} className="text-danger" /><div><h3 className="font-semibold text-foreground">Trash and recovery</h3><p className="mt-1 text-xs text-muted">Restore within 30 days. Permanent deletion is enabled after the recovery period.</p></div></div>
        {trash.length === 0 ? <p className="p-6 text-sm text-muted">Trash is empty.</p> : <ul className="divide-y divide-border">{trash.map((workspace) => { const canDeletePermanently = Boolean(workspace.permanent_delete_available); return <li key={workspace.workspace_id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"><div className="min-w-0"><OwnerDetails workspace={workspace} /><p className="mt-2 text-xs text-muted">{canDeletePermanently ? "Recovery period ended" : `Recoverable until ${formatDate(workspace.delete_after)}`}</p></div><div className="flex flex-wrap gap-2"><button type="button" disabled={saving || !workspace.can_delete || canDeletePermanently} onClick={() => void runAction(() => restoreWorkspace(workspace.workspace_id), `“${workspace.workspace_name}” was restored to Archived workspaces.`)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground disabled:opacity-50"><RotateCcw size={14} /> Restore</button><button type="button" disabled={saving || !workspace.can_delete || !canDeletePermanently} onClick={() => permanentlyDelete(workspace)} className="inline-flex items-center gap-1.5 rounded-lg bg-danger px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><ShieldAlert size={14} /> Permanently delete</button></div></li>; })}</ul>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4"><Clock3 size={17} className="text-primary" /><div><h3 className="font-semibold text-foreground">Permanent deletion history</h3><p className="mt-1 text-xs text-muted">A small record remains after workspace data is erased.</p></div></div>
        {deletionHistory.length === 0 ? <p className="p-6 text-sm text-muted">No workspaces have been permanently deleted.</p> : <ul className="divide-y divide-border">{deletionHistory.map((record) => <li key={record.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="font-medium text-foreground">{record.workspace_name}</p><p className="mt-1 text-xs text-muted">Deleted by {record.deleted_by_clerk_user_id} · {formatDate(record.created_at)}</p></div><p className="text-xs text-muted">{record.project_count} projects · {record.scan_count} scans · {record.member_count} memberships removed</p></li>)}</ul>}
      </section>

      <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm text-muted"><ShieldAlert size={17} className="mt-0.5 shrink-0 text-warning" /><p>Permanent deletion removes the workspace’s projects, scans, findings, settings, memberships, and workspace audit history. A separate deletion record remains for accountability.</p></div>
    </div>
  );
}
