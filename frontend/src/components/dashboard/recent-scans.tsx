
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type { ScanHistoryItem } from "@/lib/api";

interface RecentScansProps {
  scans: ScanHistoryItem[];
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
        <div className="px-6 py-10 text-center">
          <p className="text-sm text-muted">
            No scans have been recorded yet.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted">
                <th className="px-6 py-4 font-medium">File</th>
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
                  <td className="whitespace-nowrap px-6 py-4 font-medium text-foreground">
                    {scan.filename}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        scan.status === "COMPLETED"
                          ? "bg-success/10 text-success"
                          : "bg-surface-secondary text-muted"
                      }`}
                    >
                      {scan.status}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-foreground">
                    {scan.total_dependencies}
                  </td>

                  <td className="px-6 py-4 text-foreground">
                    {scan.vulnerability_summary?.total ?? 0}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4 text-muted">
                    {new Date(scan.created_at).toLocaleDateString()}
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
