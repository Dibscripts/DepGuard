
import type { ScanHistoryDetail } from "@/lib/api";

function escapeCsvValue(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportScanToCSV(scan: ScanHistoryDetail): void {
  const headers = [
    "Scan ID",
    "Filename",
    "Scan Date",
    "Scan Status",
    "Package Name",
    "Ecosystem",
    "Declared Version",
    "Dependency Type",

    // Vulnerability information
    "Dependency Scan Status",
    "Vulnerable",
    "Total Vulnerabilities",
    "Vulnerability ID",
    "Severity",
    "Summary",
    "Aliases",
    "Affected Versions",
    "Advisory References",

    // License information
    "License",
    "License Category",
    "License Scan Status",

    // Outdated dependency information
    "Latest Version",
    "Outdated Status",
  ];

  const rows: string[][] = [];

  for (const dependency of scan.dependencies) {
    const licenseData = [
      dependency.license ?? "UNKNOWN",
      dependency.license_category ?? "UNKNOWN",
      dependency.license_status ?? "UNKNOWN",
    ];

    const outdatedData = [
      dependency.latest_version ?? "",
      dependency.outdated_status ?? "UNKNOWN",
    ];

    const baseData = [
      String(scan.id),
      scan.filename,
      scan.created_at,
      scan.status,
      dependency.package_name,
      dependency.ecosystem,
      dependency.declared_version,
      dependency.dependency_type ?? "",
    ];

    const vulnerabilityData = [
      dependency.scan_status,
      String(dependency.vulnerable),
      String(dependency.total_vulnerabilities),
    ];

    if (dependency.findings.length === 0) {
      rows.push([
        ...baseData,
        ...vulnerabilityData,
        "",
        "",
        "",
        "",
        "",
        ...licenseData,
        ...outdatedData,
      ]);

      continue;
    }

    for (const finding of dependency.findings) {
      const affectedVersions = (finding.affected_versions ?? [])
        .map((version) => {
          const introduced = version.introduced_version ?? "Unknown";
          const fixed = version.fixed_version ?? "Not specified";
          const lastAffected = version.last_affected_version
            ? `; Last affected: ${version.last_affected_version}`
            : "";
          const limit = version.limit_version
            ? `; Range ends before: ${version.limit_version}`
            : "";

          return `Introduced: ${introduced}; Fixed: ${fixed}${lastAffected}${limit}`;
        })
        .join(" | ");

      const references = (finding.references ?? [])
        .map((reference) => reference.url)
        .join(" | ");

      rows.push([
        ...baseData,
        ...vulnerabilityData,
        finding.vulnerability_id,
        finding.severity,
        finding.summary ?? "",
        (finding.aliases ?? []).join(" | "),
        affectedVersions,
        references,
        ...licenseData,
        ...outdatedData,
      ]);
    }
  }

  const csvContent = [
    headers.map(escapeCsvValue).join(","),
    ...rows.map((row) => row.map(escapeCsvValue).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `depguard-scan-${scan.id}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
