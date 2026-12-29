"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  Search,
  History,
  FileJson,
  FileText,
  RefreshCw,
  AlertCircle,
  Eye,
  GitBranch,
} from "lucide-react";

import { getScanHistory, type ScanHistoryItem } from "@/lib/api";

function formatDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default function ScanHistoryPage() {
  const [scans, setScans] = useState<ScanHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadScans = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getScanHistory();
      setScans(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load scan history.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void loadScans();
    });
  }, [loadScans]);

  const filteredScans = useMemo(() => {
    return scans.filter((scan) => {
      const matchesSearch =
        scan.filename.toLowerCase().includes(search.toLowerCase()) ||
        String(scan.id).includes(search);

      const matchesStatus =
        statusFilter === "ALL" || scan.status.toUpperCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [scans, search, statusFilter]);

  const completedScans = scans.filter(
    (scan) => scan.status.toUpperCase() === "COMPLETED",
  ).length;

  const failedScans = scans.filter(
    (scan) => scan.status.toUpperCase() === "FAILED",
  ).length;

  function getStatusStyle(status: string) {
    switch (status.toUpperCase()) {
      case "COMPLETED":
        return "bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20";
      case "FAILED":
        return "bg-red-500/10 text-red-600 ring-1 ring-red-500/20";
      case "SKIPPED":
        return "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20";
      case "RUNNING":
      case "IN_PROGRESS":
        return "bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20";
      default:
        return "bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20";
    }
  }

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Scan History
          </h2>
          <p className="mt-2 text-sm text-muted">
            View and manage your previous dependency security scans.
          </p>
        </div>

        <button
          type="button"
          onClick={loadScans}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition-all duration-200 hover:border-primary/30 hover:bg-surface-secondary hover:shadow-sm active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Refresh scan history"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Total scans</p>
          <p className="mt-2 text-2xl font-semibold text-primary tabular-nums">
            {scans.length}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Completed scans</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-600 tabular-nums">
            {completedScans}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Failed scans</p>
          <p className="mt-2 text-2xl font-semibold text-red-600 tabular-nums">
            {failedScans}
          </p>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by filename or scan ID..."
            className="h-11 w-full rounded-lg border border-border bg-surface pl-10 pr-4 text-sm text-foreground outline-none transition-all duration-200 placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
            aria-label="Search scan history by filename or scan ID"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="h-11 rounded-lg border border-border bg-surface px-4 text-sm text-foreground outline-none transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/20"
          aria-label="Filter scans by status"
        >
          <option value="ALL">All statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="FAILED">Failed</option>
          <option value="RUNNING">Running</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="SKIPPED">Skipped</option>
        </select>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/5 p-5">
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="text-red-600" />

            <div>
              <h3 className="font-semibold text-foreground">
                Unable to load scan history
              </h3>
              <p className="mt-1 text-sm text-muted">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Scan History Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border p-5">
          <h3 className="font-semibold text-foreground">Previous Scans</h3>
          <p className="mt-1 text-xs text-muted">
            {filteredScans.length} scan(s) found
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-muted">
            Loading scan history...
          </div>
        ) : filteredScans.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <History size={24} />
            </div>

            <h3 className="mt-4 font-semibold text-foreground">
              {scans.length === 0 ? "No scans yet" : "No matching scans"}
            </h3>

            <p className="mt-2 text-sm text-muted">
              {scans.length === 0
                ? "Start your first dependency security scan to see results here."
                : "Try changing your search or status filter."}
            </p>

            {scans.length === 0 && (
              <Link
                href="/dashboard/scans"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-hover hover:shadow-md active:scale-[0.98]"
              >
                Start your first scan
                <GitBranch size={16} />
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-border bg-surface-secondary/50">
                <tr className="text-xs font-semibold text-muted">
                  <th className="px-5 py-4">Scan</th>
                  <th className="px-5 py-4">Source</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Dependencies</th>
                  <th className="px-5 py-4">Findings</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredScans.map((scan) => {
                  const findings = Number(
                    scan.vulnerability_summary?.total ??
                      Object.entries(scan.vulnerability_summary ?? {})
                        .filter(([key]) => key.toLowerCase() !== "total")
                        .reduce(
                          (total, [, value]) => total + Number(value || 0),
                          0,
                        ),
                  );

                  const isGithub = scan.source_type === "GITHUB";

                  return (
                    <tr
                      key={scan.id}
                      className="transition-colors hover:bg-surface-secondary/40"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            {isGithub ? (
                              <GitBranch size={18} />
                            ) : scan.filename === "package.json" ? (
                              <FileJson size={18} />
                            ) : (
                              <FileText size={18} />
                            )}
                          </span>

                          <div>
                            <p className="font-semibold text-foreground">
                              {scan.filename}
                            </p>
                            <p className="mt-1 text-xs text-muted">
                              Scan #{scan.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                            isGithub
                              ? "bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20"
                              : "bg-slate-500/10 text-slate-600 ring-1 ring-slate-500/20"
                          }`}
                        >
                          {isGithub ? "GitHub" : "Upload"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(scan.status)}`}
                        >
                          {scan.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span className="font-semibold text-primary tabular-nums">
                          {scan.total_dependencies}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`font-semibold tabular-nums ${
                            findings > 0 ? "text-danger" : "text-success"
                          }`}
                        >
                          {findings}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">
                        {formatDate(scan.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <Link
                          href={`/dashboard/history/${scan.id}`}
                          className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
                        >
                          <Eye size={16} />
                          Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
