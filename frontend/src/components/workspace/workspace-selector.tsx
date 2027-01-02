"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { getManagedWorkspaces, setActiveWorkspace } from "@/lib/api";
import type { ServerWorkspace } from "@/lib/server-identity";

export function WorkspaceSelector({
  workspaces,
  activeWorkspaceId,
}: {
  workspaces: ServerWorkspace[];
  activeWorkspaceId: number | null;
}) {
  const router = useRouter();
  const [options, setOptions] = useState(workspaces);
  const [selectedId, setSelectedId] = useState(
    activeWorkspaceId ? String(activeWorkspaceId) : "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (options.length > 0) return;

    let active = true;
    getManagedWorkspaces()
      .then((records) => {
        if (!active) return;
        setOptions(records
          .filter((item) => item.can_access || item.can_delete)
          .map((item) => ({
            workspace_id: item.workspace_id,
            workspace_name: item.workspace_name,
            role: "ADMIN" as const,
          })));
      })
      .catch(() => {
        // Members do not have access to the Admin-only workspace list.
      });
    return () => { active = false; };
  }, [options.length]);

  async function handleContinue() {
    const workspaceId = Number(selectedId);
    if (!Number.isSafeInteger(workspaceId) || workspaceId <= 0) {
      setError("Choose a workspace to continue.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      const workspace = await setActiveWorkspace(workspaceId);
      router.replace(workspace.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (selectionError) {
      setError(selectionError instanceof Error ? selectionError.message : "Unable to switch workspace.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-lg rounded-2xl border border-border bg-surface p-7 shadow-sm">
        <p className="text-sm font-medium text-primary">Workspace access</p>
        <h1 className="mt-2 text-2xl font-semibold text-foreground">Choose a workspace</h1>
        <p className="mt-3 text-sm leading-6 text-muted">Select the workspace you want to open. Your projects and scans will follow this selection.</p>
        <label htmlFor="active-workspace" className="mt-6 block text-sm font-medium text-foreground">Workspace</label>
        <select
          id="active-workspace"
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
          className="mt-2 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
        >
          <option value="">Select a workspace</option>
          {options.map((workspace) => (
            <option key={workspace.workspace_id} value={workspace.workspace_id}>
              {workspace.workspace_name} · {workspace.role === "ADMIN" ? "Admin" : "Member"}
            </option>
          ))}
        </select>
        {options.length === 0 && (
          <p role="alert" className="mt-3 text-sm text-danger">
            No accessible active workspaces were found for this account. Try again after refreshing, or create a workspace below.
          </p>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        <button
          type="button"
          onClick={handleContinue}
          disabled={saving || !selectedId}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? <LoaderCircle size={17} className="animate-spin" /> : <ArrowRight size={17} />}
          {saving ? "Opening workspace…" : "Continue"}
        </button>
        <Link href="/workspace/new" className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-border px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface-secondary">
          Create another workspace
        </Link>
      </section>
    </main>
  );
}

export function WorkspaceSwitcher({
  workspaces,
  activeWorkspaceId,
  allowCreateWorkspace = true,
  showSingleWorkspaceAsLabel = false,
}: {
  workspaces: ServerWorkspace[];
  activeWorkspaceId: number;
  allowCreateWorkspace?: boolean;
  showSingleWorkspaceAsLabel?: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const activeWorkspace = workspaces.find(
    (workspace) => workspace.workspace_id === activeWorkspaceId,
  );

  if (showSingleWorkspaceAsLabel && workspaces.length === 1 && activeWorkspace) {
    return (
      <p className="truncate px-1 py-2 text-xs font-medium text-foreground" aria-label={`Active workspace: ${activeWorkspace.workspace_name}`}>
        {activeWorkspace.workspace_name}
      </p>
    );
  }

  async function handleChange(workspaceId: number) {
    if (workspaceId === activeWorkspaceId) return;
    try {
      setSaving(true);
      setError("");
      const workspace = await setActiveWorkspace(workspaceId);
      router.replace(workspace.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (selectionError) {
      setError(selectionError instanceof Error ? selectionError.message : "Unable to switch workspace.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-w-0">
      <label className="sr-only" htmlFor="workspace-switcher">Active workspace</label>
      <select
        id="workspace-switcher"
        value={activeWorkspaceId}
        disabled={saving}
        onChange={(event) => void handleChange(Number(event.target.value))}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "workspace-switcher-error" : undefined}
        className="max-w-52 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground outline-none focus:border-primary disabled:opacity-60"
      >
        {workspaces.map((workspace) => (
          <option key={workspace.workspace_id} value={workspace.workspace_id}>
            {workspace.workspace_name} · {workspace.role === "ADMIN" ? "Admin" : "Member"}
          </option>
        ))}
      </select>
      {error && <span id="workspace-switcher-error" role="alert" className="sr-only">{error}</span>}
      {allowCreateWorkspace && (
        <Link href="/workspace/new" className="mt-2 block truncate px-1 text-[11px] font-medium text-primary hover:underline">+ Create workspace</Link>
      )}
    </div>
  );
}
