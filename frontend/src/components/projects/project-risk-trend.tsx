"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ProjectRiskTrendPoint } from "@/lib/api";

interface ProjectRiskTrendProps {
  data: ProjectRiskTrendPoint[];
  onExport: () => void;
}

export function ProjectRiskTrend({ data, onExport }: ProjectRiskTrendProps) {
  const chartData = data.map((point) => ({
    ...point,
    scan: `#${point.scan_id}`,
  }));

  return (
    <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-foreground">Project risk trend</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Findings and outdated packages across the 12 most recent completed scans.
          </p>
        </div>
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/30 hover:bg-surface-secondary"
        >
          Export trend CSV
        </button>
      </div>

      {chartData.length === 0 ? (
        <div className="mt-5 flex h-56 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted">
          No completed scan history is available yet.
        </div>
      ) : (
        <>
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="scan" tick={{ fontSize: 11, fill: "var(--color-muted)" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--color-muted)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  labelFormatter={(label, payload) => {
                    const item = payload?.[0]?.payload as ProjectRiskTrendPoint | undefined;
                    return item ? `Scan #${item.scan_id} · ${new Date(item.created_at).toLocaleString()}` : label;
                  }}
                  contentStyle={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: "10px", fontSize: "12px", color: "var(--color-foreground)" }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="findings" name="Vulnerability findings" stroke="#dc2626" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="outdated_dependencies" name="Outdated packages" stroke="#d97706" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="vulnerable_dependencies" name="Vulnerable packages" stroke="#7c3aed" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          {chartData.length === 1 && (
            <p className="mt-2 text-xs text-muted">Run another project scan to see how risk changes over time.</p>
          )}
        </>
      )}
    </section>
  );
}
