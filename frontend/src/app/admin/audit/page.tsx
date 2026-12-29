"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardList, Filter, LoaderCircle, RefreshCw, Search } from "lucide-react";
import { getAuditLogs, type AuditLogItem, type AuditLogPage } from "@/lib/api";

const actionLabels: Record<string, string> = {
  INVITATION_CREATED: "Invitation sent",
  INVITATION_LINKED: "Invitation connected",
  INVITATION_FAILED: "Invitation failed",
  INVITATION_ACCEPTED: "Invitation accepted",
  INVITATION_REVOKED: "Invitation revoked",
  INVITATION_EXPIRED: "Invitation expired",
  WORKSPACE_CREATED: "Workspace created",
  SCAN_TRASHED: "Scan moved to trash",
  SCANS_BULK_TRASHED: "Scans moved to trash",
  SCAN_RESTORED: "Scan restored",
  SCAN_PERMANENTLY_DELETED: "Scan permanently deleted",
  MEMBER_ADDED: "Member added",
  MEMBER_ROLE_CHANGED: "Role changed",
  MEMBER_REMOVED: "Member removed",
  WORKSPACE_SETTINGS_UPDATED: "Workspace settings changed",
  PROJECT_CREATED: "Project created",
  PROJECT_UPDATED: "Project updated",
  PROJECT_ARCHIVED: "Project archived",
  PROJECT_RESTORED: "Project restored",
  PROJECT_DELETED: "Project deleted",
  SCAN_DELETED: "Scan deleted",
  SCANS_BULK_DELETED: "Scans deleted",
};

function actorLabel(item: AuditLogItem) {
  return item.actor?.email ?? item.actor?.clerk_user_id ?? "System";
}

function AuditDetails({ details }: { details: Record<string, unknown> | null }) {
  if (!details || Object.keys(details).length === 0) return null;
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-xs font-semibold text-primary">View change details</summary>
      <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-surface-secondary/60 p-3 text-xs leading-5 text-muted">{JSON.stringify(details, null, 2)}</pre>
    </details>
  );
}

export default function AdminAuditPage() {
  const [data, setData] = useState<AuditLogPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [applied, setApplied] = useState({ search: "", action: "", entity_type: "", from_date: "", to_date: "" });
  const [offset, setOffset] = useState(0);
  const pageSize = 25;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getAuditLogs({ ...applied, offset, limit: pageSize });
      setData(result);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load workspace audit history.");
    } finally {
      setLoading(false);
    }
  }, [applied, offset]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOffset(0);
    setApplied({ search: search.trim(), action, entity_type: entityType, from_date: fromDate, to_date: toDate });
  }

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const canGoBack = offset > 0;
  const canGoForward = offset + pageSize < total;

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div>
        <p className="text-sm font-medium text-primary">Workspace administration</p>
        <h2 className="mt-2 flex items-center gap-3 text-3xl font-semibold tracking-tight text-foreground"><ClipboardList size={28} /> Audit history</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">A workspace-scoped record of invitations, team changes, project updates, settings changes, and scan cleanup. Entries are written with the change and can’t be edited from DepGuard.</p>
      </div>

      <form onSubmit={applyFilters} className="rounded-2xl border border-border bg-surface p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="lg:col-span-2">
            <span className="mb-2 block text-xs font-semibold text-muted">Search activity or actor</span>
            <span className="flex items-center gap-2 rounded-lg border border-border bg-background px-3"><Search size={16} className="shrink-0 text-muted" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, email, action…" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-foreground outline-none" /></span>
          </label>
          <label>
            <span className="mb-2 block text-xs font-semibold text-muted">Action</span>
            <select value={action} onChange={(event) => setAction(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground">
              <option value="">All actions</option>
              {Object.entries(actionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-2 block text-xs font-semibold text-muted">Item</span>
            <select value={entityType} onChange={(event) => setEntityType(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground">
              <option value="">All items</option><option value="WORKSPACE">Workspace</option><option value="MEMBER">Members</option><option value="INVITATION">Invitations</option><option value="PROJECT">Projects</option><option value="WORKSPACE_SETTINGS">Workspace settings</option><option value="SCAN">Scans</option>
            </select>
          </label>
          <button type="submit" className="inline-flex items-center justify-center gap-2 self-end rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"><Filter size={16} /> Apply filters</button>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:max-w-md">
          <label><span className="mb-2 block text-xs font-semibold text-muted">From</span><input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground" /></label>
          <label><span className="mb-2 block text-xs font-semibold text-muted">Through</span><input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground" /></label>
        </div>
      </form>

      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"><span>{error}</span><button type="button" onClick={() => void load()} className="inline-flex items-center gap-2 font-semibold"><RefreshCw size={15} /> Retry</button></div>}

      <section className="overflow-hidden rounded-2xl border border-border bg-surface" aria-label="Workspace audit events">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div><h3 className="font-semibold text-foreground">Activity</h3><p className="mt-1 text-xs text-muted">{loading ? "Loading records…" : `${total} matching ${total === 1 ? "record" : "records"}`}</p></div>
          <button type="button" onClick={() => void load()} disabled={loading} aria-label="Refresh audit history" className="rounded-lg border border-border p-2 text-muted hover:text-foreground disabled:opacity-50"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /></button>
        </div>
        {loading && items.length === 0 ? (
          <div className="flex items-center justify-center gap-2 px-6 py-14 text-sm text-muted"><LoaderCircle size={18} className="animate-spin" /> Loading audit history…</div>
        ) : !loading && items.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-muted">No audit records match these filters.</p>
        ) : (
          <ol className="divide-y divide-border">
            {items.map((item) => (
              <li key={item.id} className="px-5 py-4 sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">{actionLabels[item.action] ?? item.action.replaceAll("_", " ")}</span><span className="text-[11px] font-medium uppercase tracking-wide text-muted">{item.entity_type}{item.entity_id ? ` · #${item.entity_id}` : ""}</span></div>
                    <p className="mt-2 text-sm font-medium text-foreground">{item.summary}</p>
                    <p className="mt-1 text-xs text-muted">By {actorLabel(item)}</p>
                    <AuditDetails details={item.details} />
                  </div>
                  <time dateTime={item.created_at} className="shrink-0 text-xs text-muted">{new Date(item.created_at).toLocaleString()}</time>
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted">
          <span>{total ? `${offset + 1}–${Math.min(offset + items.length, total)} of ${total}` : "0 records"}</span>
          <div className="flex gap-2"><button type="button" disabled={!canGoBack || loading} onClick={() => setOffset((value) => Math.max(0, value - pageSize))} className="rounded-lg border border-border px-3 py-2 font-medium disabled:opacity-40">Previous</button><button type="button" disabled={!canGoForward || loading} onClick={() => setOffset((value) => value + pageSize)} className="rounded-lg border border-border px-3 py-2 font-medium disabled:opacity-40">Next</button></div>
        </div>
      </section>
    </div>
  );
}
