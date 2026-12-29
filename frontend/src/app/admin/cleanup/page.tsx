"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, Check, ChevronLeft, ChevronRight, LoaderCircle, RefreshCw, Search, Trash2, Undo2 } from "lucide-react";
import {
  getCleanupCandidates,
  getProjects,
  getScanTrash,
  moveScansToTrash,
  permanentlyDeleteScan,
  restoreScan,
  type CleanupScanCandidate,
  type Project,
  type ScanPage,
  type ScanTrashItem,
} from "@/lib/api";

const pageSize = 50;

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

export default function AdminScanCleanupPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [candidates, setCandidates] = useState<ScanPage<CleanupScanCandidate> | null>(null);
  const [trash, setTrash] = useState<ScanPage<ScanTrashItem> | null>(null);
  const [projectId, setProjectId] = useState("");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [applied, setApplied] = useState({ project_id: "", status: "", from_date: "", to_date: "" });
  const [candidateOffset, setCandidateOffset] = useState(0);
  const [trashOffset, setTrashOffset] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const filters = useMemo(() => ({
    ...(applied.project_id ? { project_id: Number(applied.project_id) } : {}),
    ...(applied.status ? { status: applied.status } : {}),
    ...(applied.from_date ? { from_date: applied.from_date } : {}),
    ...(applied.to_date ? { to_date: applied.to_date } : {}),
    offset: candidateOffset,
    limit: pageSize,
  }), [applied, candidateOffset]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [projectData, candidateData, trashData] = await Promise.all([
        getProjects(true),
        getCleanupCandidates(filters),
        getScanTrash(trashOffset, pageSize),
      ]);
      setProjects(projectData);
      setCandidates(candidateData);
      setTrash(trashData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load scan cleanup data.");
    } finally {
      setLoading(false);
    }
  }, [filters, trashOffset]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCandidateOffset(0);
    setSelectedIds([]);
    setApplied({ project_id: projectId, status, from_date: fromDate, to_date: toDate });
  }

  const visibleCandidates = candidates?.items ?? [];
  const visibleIds = visibleCandidates.map((scan) => scan.id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  function toggleScan(scanId: number) {
    setSelectedIds((current) => current.includes(scanId) ? current.filter((id) => id !== scanId) : [...current, scanId]);
  }

  function toggleVisible() {
    setSelectedIds((current) => {
      if (allVisibleSelected) return current.filter((id) => !visibleIds.includes(id));
      const additions = visibleIds.filter((id) => !current.includes(id)).slice(0, Math.max(0, 100 - current.length));
      return [...current, ...additions];
    });
  }

  async function moveSelectedToTrash() {
    if (!selectedIds.length) return;
    const confirmed = window.confirm(`Move ${selectedIds.length} selected scan(s) to trash? They will be hidden from dashboards and can be restored for 30 days.`);
    if (!confirmed) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await moveScansToTrash(selectedIds);
      setSelectedIds([]);
      setNotice(`${result.deleted_count} scan(s) moved to trash. Restore them within 30 days from this page.`);
      await load();
    } catch (cleanupError) {
      setError(cleanupError instanceof Error ? cleanupError.message : "Unable to move scans to trash.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore(scan: ScanTrashItem) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await restoreScan(scan.id);
      setNotice(`Scan ${scan.filename} restored to scan history.`);
      await load();
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : "Unable to restore this scan.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePermanentDelete(scan: ScanTrashItem) {
    const confirmed = window.confirm(`Permanently delete scan #${scan.id} (${scan.filename}) and its dependency and vulnerability records? This cannot be undone.`);
    if (!confirmed) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await permanentlyDeleteScan(scan.id);
      setNotice(`Scan ${scan.filename} and its stored findings were permanently deleted.`);
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to permanently delete this scan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div>
        <p className="text-sm font-medium text-primary">Workspace administration</p>
        <h2 className="mt-2 flex items-center gap-3 text-3xl font-semibold tracking-tight text-foreground"><Trash2 size={28} /> Scan cleanup</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Filter scans by project, status, and date before moving selected records to trash. Trashed scans leave dashboards and project risk totals, remain recoverable for 30 days, and are permanently removed only after a separate confirmation.</p>
      </div>

      {error && <div role="alert" className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <form onSubmit={applyFilters} className="rounded-2xl border border-border bg-surface p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label>
            <span className="mb-2 block text-xs font-semibold text-muted">Project</span>
            <select value={projectId} onChange={(event) => setProjectId(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"><option value="">All projects and standalone scans</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}{project.is_archived ? " (Archived)" : ""}</option>)}</select>
          </label>
          <label>
            <span className="mb-2 block text-xs font-semibold text-muted">Scan status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground"><option value="">All statuses</option><option value="COMPLETED">Completed</option><option value="FAILED">Failed</option><option value="RUNNING">Running</option><option value="IN_PROGRESS">In progress</option><option value="SKIPPED">Skipped</option></select>
          </label>
          <label>
            <span className="mb-2 block text-xs font-semibold text-muted">From scan date</span>
            <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground" />
          </label>
          <label>
            <span className="mb-2 block text-xs font-semibold text-muted">Through scan date</span>
            <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground" />
          </label>
          <button type="submit" className="inline-flex items-center justify-center gap-2 self-end rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"><Search size={16} /> Find scans</button>
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div><h3 className="font-semibold text-foreground">Active scan records</h3><p className="mt-1 text-xs text-muted">{candidates ? `${candidates.total} scans match the current filters` : "Loading matching scans…"}</p></div>
          <button type="button" onClick={() => void load()} disabled={loading || saving} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted hover:text-foreground disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh</button>
        </div>
        {loading && !candidates ? <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted"><LoaderCircle size={17} className="animate-spin" /> Loading scans…</div> : visibleCandidates.length === 0 ? <p className="p-10 text-center text-sm text-muted">No active scans match these filters.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-border bg-surface-secondary/40"><tr className="text-xs font-semibold text-muted"><th className="w-12 px-5 py-3"><input type="checkbox" aria-label="Select all visible scans" checked={allVisibleSelected} onChange={toggleVisible} /></th><th className="px-4 py-3">Scan</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Dependencies</th><th className="px-4 py-3">Scanned at</th></tr></thead>
              <tbody className="divide-y divide-border">{visibleCandidates.map((scan) => <tr key={scan.id} className="hover:bg-surface-secondary/30"><td className="px-5 py-4"><input type="checkbox" aria-label={`Select scan ${scan.filename}`} checked={selectedIds.includes(scan.id)} disabled={saving || (!selectedIds.includes(scan.id) && selectedIds.length >= 100)} onChange={() => toggleScan(scan.id)} /></td><td className="px-4 py-4"><p className="font-medium text-foreground">{scan.filename}</p><p className="mt-1 text-xs text-muted">Scan #{scan.id} · {scan.source_type === "GITHUB" ? "GitHub" : "Manifest"}</p></td><td className="px-4 py-4 text-muted">{scan.project_name ?? "Standalone scan"}</td><td className="px-4 py-4"><span className="rounded-full bg-surface-secondary px-2.5 py-1 text-xs font-semibold text-foreground">{scan.status}</span></td><td className="px-4 py-4 tabular-nums text-foreground">{scan.total_dependencies}</td><td className="px-4 py-4 text-xs text-muted">{formatDate(scan.created_at)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
          <div className="text-xs text-muted">{selectedIds.length}/100 selected per batch · other project scans remain untouched</div>
          <div className="flex items-center gap-2"><button type="button" disabled={!candidates || candidateOffset === 0 || saving} onClick={() => setCandidateOffset((value) => Math.max(0, value - pageSize))} className="rounded-lg border border-border p-2 text-muted disabled:opacity-40" aria-label="Previous scan page"><ChevronLeft size={16} /></button><span className="px-2 text-xs text-muted">{candidates?.total ? `${candidateOffset + 1}–${Math.min(candidateOffset + visibleCandidates.length, candidates.total)} of ${candidates.total}` : "0 scans"}</span><button type="button" disabled={!candidates || candidateOffset + pageSize >= candidates.total || saving} onClick={() => setCandidateOffset((value) => value + pageSize)} className="rounded-lg border border-border p-2 text-muted disabled:opacity-40" aria-label="Next scan page"><ChevronRight size={16} /></button><button type="button" disabled={selectedIds.length === 0 || saving} onClick={() => void moveSelectedToTrash()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{saving ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />} Move to trash</button></div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6"><CalendarClock size={19} className="text-primary" /><div><h3 className="font-semibold text-foreground">Trash and recovery</h3><p className="mt-1 text-xs text-muted">Restore within 30 days, or permanently delete with confirmation.</p></div></div>
        {loading && !trash ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-muted"><LoaderCircle size={17} className="animate-spin" /> Loading trash…</div> : !trash?.items.length ? <p className="p-10 text-center text-sm text-muted">Trash is empty.</p> : <ul className="divide-y divide-border">{trash.items.map((scan) => {
          const canRestore = scan.can_restore;
          return <li key={scan.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div className="min-w-0"><p className="truncate font-medium text-foreground">{scan.filename} <span className="font-normal text-muted">· #{scan.id}</span></p><p className="mt-1 text-xs text-muted">{scan.project_name ?? "Standalone scan"} · moved {formatDate(scan.deleted_at)}</p><p className="mt-1 text-xs text-muted">{canRestore ? `Restorable until ${formatDate(scan.restore_until)}` : "30-day restore period ended"}</p></div><div className="flex flex-wrap gap-2"><button type="button" disabled={!canRestore || saving} onClick={() => void handleRestore(scan)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground disabled:opacity-40"><Undo2 size={14} /> Restore</button><button type="button" disabled={saving} onClick={() => void handlePermanentDelete(scan)} className="inline-flex items-center gap-2 rounded-lg border border-danger/30 px-3 py-2 text-xs font-semibold text-danger hover:bg-danger/5 disabled:opacity-40"><Trash2 size={14} /> Delete permanently</button></div></li>;
        })}</ul>}
        <div className="flex items-center justify-between border-t border-border px-5 py-3"><span className="text-xs text-muted">{trash?.total ?? 0} trashed scan(s)</span><div className="flex gap-2"><button type="button" disabled={!trash || trashOffset === 0 || saving} onClick={() => setTrashOffset((value) => Math.max(0, value - pageSize))} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted disabled:opacity-40">Previous</button><button type="button" disabled={!trash || trashOffset + pageSize >= trash.total || saving} onClick={() => setTrashOffset((value) => value + pageSize)} className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-muted disabled:opacity-40">Next</button></div></div>
      </section>
      <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-secondary/40 p-4 text-sm text-muted"><Check size={17} className="mt-0.5 shrink-0 text-primary" /><p>Moving a scan to trash hides that scan and its findings from scan history, project summaries, risk trends, comparisons, and Admin totals. The project and its other scans stay intact. Restoring brings the scan and findings back; permanent deletion removes the scan and its saved dependency and vulnerability records.</p></div>
    </div>
  );
}
