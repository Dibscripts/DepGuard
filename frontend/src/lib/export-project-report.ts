import type { ProjectRiskTrendPoint } from "@/lib/api";

function quote(value: unknown): string {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export function exportProjectRiskTrendCsv(
  projectName: string,
  points: ProjectRiskTrendPoint[],
): void {
  const header = [
    "Project",
    "Scan ID",
    "Scan Date",
    "Total Dependencies",
    "Vulnerable Packages",
    "Vulnerability Findings",
    "Critical",
    "High",
    "Medium",
    "Low",
    "Outdated Packages",
  ];
  const rows = points.map((point) => [
    projectName,
    point.scan_id,
    point.created_at,
    point.total_dependencies,
    point.vulnerable_dependencies,
    point.findings,
    point.critical,
    point.high,
    point.medium,
    point.low,
    point.outdated_dependencies,
  ]);
  const csv = [header, ...rows].map((row) => row.map(quote).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `depguard-project-${projectName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "report"}-risk-trend.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
