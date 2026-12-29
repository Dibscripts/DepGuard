
import Link from "next/link";
import { ArrowRight, GitBranch, FileUp } from "lucide-react";

import type { ScanHistoryItem } from "@/lib/api";

interface RecentScansProps {
  scans: ScanHistoryItem[];
}

function getStatusStyle(status: string) {
  switch (status.toUpperCase()) {
    case "COMPLETED":
      return "bg-success/10 text-success";

    case "FAILED":
      return "bg-danger/10 text-danger";

    case "PARTIAL":
    case "PARTIALLY_COMPLETED":
      return "bg-warning/10 text-warning";

    default:
      return "bg-surface-secondary text-muted";
  }
}

function formatDate(date: string) {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Invalid date";
  }

  return parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function RecentScans({ scans }: RecentScansProps) {
  const recentScans = scans.slice(0, 5);

  return (
    <section className="rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-5">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            Recent Scans
          </h3>

          <p className="mt-1 text-sm text-muted">
            Your latest dependency security scans.
          </p>
        </div>

        <Link
          href="/dashboard/history"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:opacity-80"
        >
          View all
          <ArrowRight size={16} />
        </Link>
      </div>

      {recentScans.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ArrowRight size={22} />
          </div>

          <h4 className="mt-4 text-sm font-semibold text-foreground">
            No scans yet
          </h4>

          <p className="mt-2 text-sm text-muted">
            Start by scanning a dependency manifest or a public GitHub repository.
          </p>

          <Link
            href="/dashboard/scans"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-hover hover:shadow-md active:scale-[0.98]"
          >
            Start your first scan
            <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th className="px-6 py-4 font-medium">File / Repository</th>
                <th className="px-6 py-4 font-medium">Source</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Dependencies</th>
                <th className="px-6 py-4 font-medium">Findings</th>
                <th className="px-6 py-4 font-medium">Date</th>
              </tr>
            </thead>

            <tbody>
              {recentScans.map((scan) => (
                <tr
                  key={scan.id}
                  className="border-b border-border last:border-0 transition-colors hover:bg-surface-secondary/40"
                >
                  <td
                    className="max-w-[260px] truncate px-6 py-4 font-medium text-foreground"
                    title={scan.filename}
                  >
                    {scan.filename}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4">
                    <span className="inline-flex items-center gap-2 text-xs text-muted">
                      {scan.source_type === "GITHUB" ? (
                        <>
                          <GitBranch size={15} />
                          GitHub
                        </>
                      ) : (
                        <>
                          <FileUp size={15} />
                          Upload
                        </>
                      )}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${getStatusStyle(scan.status)}`}
                    >
                      {scan.status.replaceAll("_", " ")}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-foreground tabular-nums">
                    {scan.total_dependencies.toLocaleString()}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-foreground tabular-nums">
                    {(scan.vulnerability_summary?.total ?? 0).toLocaleString()}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-muted">
                    {formatDate(scan.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
