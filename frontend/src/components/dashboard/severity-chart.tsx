
"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface SeverityChartProps {
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    unknown: number;
  };
}

const severityColors: Record<string, string> = {
  Critical: "#dc2626",
  High: "#ea580c",
  Medium: "#d97706",
  Low: "#2563eb",
  Unknown: "#64748b",
};

export function SeverityChart({ summary }: SeverityChartProps) {
  const data = [
    { severity: "Critical", count: summary.critical },
    { severity: "High", count: summary.high },
    { severity: "Medium", count: summary.medium },
    { severity: "Low", count: summary.low },
    { severity: "Unknown", count: summary.unknown },
  ];

  const totalFindings = data.reduce(
    (total, item) => total + item.count,
    0
  );

  return (
    <div className="rounded-xl border border-border bg-surface p-6">
      <div className="mb-6">
        <h3 className="text-base font-semibold text-foreground">
          Vulnerability Severity Breakdown
        </h3>

        <p className="mt-1 text-sm text-muted">
          Distribution of detected vulnerability findings.
        </p>
      </div>

      {totalFindings === 0 ? (
        <div
          role="status"
          className="flex h-[280px] flex-col items-center justify-center rounded-lg border border-dashed border-border"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10 text-success">
            <span className="text-xl font-semibold">0</span>
          </div>

          <p className="mt-4 text-sm font-medium text-foreground">
            No vulnerability findings
          </p>

          <p className="mt-2 text-center text-xs text-muted">
            No vulnerability findings are recorded in the latest completed scan.
          </p>
        </div>
      ) : (
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--color-border)"
              />

              <XAxis
                dataKey="severity"
                tick={{
                  fontSize: 12,
                  fill: "var(--color-muted)",
                }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                allowDecimals={false}
                tick={{
                  fontSize: 12,
                  fill: "var(--color-muted)",
                }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                cursor={{ fill: "var(--color-surface-secondary)" }}
                contentStyle={{
                  backgroundColor: "var(--color-surface)",
                  border: "1px solid var(--color-border)",
                  borderRadius: "10px",
                  fontSize: "12px",
                  color: "var(--color-foreground)",
                }}
              />

              <Bar
                dataKey="count"
                name="Findings"
                radius={[5, 5, 0, 0]}
                maxBarSize={48}
              >
                {data.map((item) => (
                  <Cell
                    key={item.severity}
                    fill={severityColors[item.severity]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
