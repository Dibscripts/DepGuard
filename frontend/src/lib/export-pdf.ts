
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import type { ScanHistoryDetail } from "@/lib/api";

export function exportScanToPDF(scan: ScanHistoryDetail): void {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  const primaryColor: [number, number, number] = [37, 99, 235];
  const darkColor: [number, number, number] = [30, 41, 59];
  const mutedColor: [number, number, number] = [100, 116, 139];

  // License statistics
  const licenseStats = {
    completed: 0,
    skipped: 0,
    failed: 0,
    permissive: 0,
    copyleft: 0,
    weakCopyleft: 0,
    proprietary: 0,
    unknown: 0,
  };

  // Outdated dependency statistics
  const outdatedStats = {
    outdated: 0,
    upToDate: 0,
    skipped: 0,
    failed: 0,
    unknown: 0,
  };

  scan.dependencies.forEach((dependency) => {
    if (dependency.license_status === "COMPLETED") {
      licenseStats.completed++;

      switch (dependency.license_category) {
        case "PERMISSIVE":
          licenseStats.permissive++;
          break;
        case "COPYLEFT":
          licenseStats.copyleft++;
          break;
        case "WEAK_COPYLEFT":
          licenseStats.weakCopyleft++;
          break;
        case "PROPRIETARY":
          licenseStats.proprietary++;
          break;
        default:
          licenseStats.unknown++;
          break;
      }
    } else if (dependency.license_status === "SKIPPED") {
      licenseStats.skipped++;
    } else if (dependency.license_status === "FAILED") {
      licenseStats.failed++;
    } else {
      licenseStats.unknown++;
    }

    switch (dependency.outdated_status) {
      case "OUTDATED":
        outdatedStats.outdated++;
        break;
      case "UP_TO_DATE":
        outdatedStats.upToDate++;
        break;
      case "SKIPPED":
        outdatedStats.skipped++;
        break;
      case "FAILED":
        outdatedStats.failed++;
        break;
      default:
        outdatedStats.unknown++;
        break;
    }
  });

  // Header
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 35, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("DepGuard Security Report", 14, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Open-Source Dependency & License Auditor", 14, 24);

  // Scan Information
  let y = 45;

  doc.setTextColor(...darkColor);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(`Scan Report #${scan.id}`, 14, y);

  y += 9;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...mutedColor);

  doc.text(`File: ${scan.filename}`, 14, y);
  doc.text(`Status: ${scan.status}`, 110, y);

  y += 6;

  doc.text(
    `Scan Date: ${new Date(scan.created_at).toLocaleString()}`,
    14,
    y
  );

  // Dependency Statistics
  y += 12;

  doc.setTextColor(...darkColor);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Dependency Statistics", 14, y);

  autoTable(doc, {
    startY: y + 4,
    head: [[
      "Total Dependencies",
      "Scanned",
      "Skipped",
      "Failed",
    ]],
    body: [[
      scan.total_dependencies,
      scan.scanned_dependencies,
      scan.skipped_dependencies,
      scan.failed_dependencies,
    ]],
    theme: "grid",
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
    },
    styles: {
      fontSize: 9,
      cellPadding: 4,
    },
  });

  // Vulnerability Summary
  const summary = scan.vulnerability_summary ?? {};

  const severityData = [
    ["Critical", summary.critical ?? 0],
    ["High", summary.high ?? 0],
    ["Medium", summary.medium ?? 0],
    ["Low", summary.low ?? 0],
    ["Unknown", summary.unknown ?? 0],
  ];

  const afterStats = (
    doc as jsPDF & {
      lastAutoTable?: { finalY: number };
    }
  ).lastAutoTable?.finalY ?? y;

  y = afterStats + 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...darkColor);
  doc.text("Vulnerability Summary", 14, y);

  autoTable(doc, {
    startY: y + 4,
    head: [["Severity", "Number of Findings"]],
    body: severityData.map(([severity, count]) => [
      String(severity),
      String(count),
    ]),
    theme: "grid",
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
  });

  // License Audit Summary
  const afterSeverity = (
    doc as jsPDF & {
      lastAutoTable?: { finalY: number };
    }
  ).lastAutoTable?.finalY ?? y;

  y = afterSeverity + 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...darkColor);
  doc.text("License Audit Summary", 14, y);

  autoTable(doc, {
    startY: y + 4,
    head: [[
      "Completed",
      "Skipped",
      "Failed",
      "Permissive",
      "Copyleft",
      "Weak Copyleft",
      "Proprietary",
      "Unknown",
    ]],
    body: [[
      String(licenseStats.completed),
      String(licenseStats.skipped),
      String(licenseStats.failed),
      String(licenseStats.permissive),
      String(licenseStats.copyleft),
      String(licenseStats.weakCopyleft),
      String(licenseStats.proprietary),
      String(licenseStats.unknown),
    ]],
    theme: "grid",
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
    },
    styles: {
      fontSize: 8,
      cellPadding: 3,
      halign: "center",
    },
  });

  // Outdated Dependency Summary
  const afterLicenseSummary = (
    doc as jsPDF & {
      lastAutoTable?: { finalY: number };
    }
  ).lastAutoTable?.finalY ?? y;

  y = afterLicenseSummary + 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...darkColor);
  doc.text("Outdated Dependency Summary", 14, y);

  autoTable(doc, {
    startY: y + 4,
    head: [[
      "Outdated",
      "Up to Date",
      "Skipped",
      "Failed",
      "Unknown",
    ]],
    body: [[
      String(outdatedStats.outdated),
      String(outdatedStats.upToDate),
      String(outdatedStats.skipped),
      String(outdatedStats.failed),
      String(outdatedStats.unknown),
    ]],
    theme: "grid",
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
      halign: "center",
    },
  });

  // Dependency Inventory
  const afterOutdatedSummary = (
    doc as jsPDF & {
      lastAutoTable?: { finalY: number };
    }
  ).lastAutoTable?.finalY ?? y;

  y = afterOutdatedSummary + 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...darkColor);
  doc.text("Dependency Inventory", 14, y);

  const dependencyRows = scan.dependencies.map((dependency) => [
    dependency.package_name,
    dependency.ecosystem,
    dependency.declared_version,
    dependency.dependency_type ?? "-",
    dependency.scan_status,
    dependency.vulnerable ? "Yes" : "No",
    String(dependency.total_vulnerabilities),
  ]);

  autoTable(doc, {
    startY: y + 4,
    head: [[
      "Package",
      "Ecosystem",
      "Version",
      "Type",
      "Status",
      "Vulnerable",
      "Findings",
    ]],
    body: dependencyRows,
    theme: "striped",
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
    },
    styles: {
      fontSize: 8,
      cellPadding: 3,
      overflow: "linebreak",
    },
    columnStyles: {
      0: { cellWidth: 43 },
      1: { cellWidth: 25 },
      2: { cellWidth: 32 },
      3: { cellWidth: 25 },
      4: { cellWidth: 25 },
      5: { cellWidth: 25 },
      6: { cellWidth: 20 },
    },
  });

  // Dependency License Details
  doc.addPage();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...darkColor);
  doc.text("Dependency License Details", 14, 18);

  const licenseRows = scan.dependencies.map((dependency) => [
    dependency.package_name,
    dependency.ecosystem,
    dependency.declared_version,
    dependency.license ?? "UNKNOWN",
    (dependency.license_category ?? "UNKNOWN").replaceAll("_", " "),
    dependency.license_status ?? "UNKNOWN",
  ]);

  autoTable(doc, {
    startY: 24,
    head: [[
      "Package",
      "Ecosystem",
      "Version",
      "License",
      "License Category",
      "License Status",
    ]],
    body:
      licenseRows.length > 0
        ? licenseRows
        : [["-", "-", "-", "No license records.", "-", "-"]],
    theme: "striped",
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
    },
    styles: {
      fontSize: 8,
      cellPadding: 3,
      overflow: "linebreak",
      valign: "middle",
    },
    columnStyles: {
      0: { cellWidth: 45 },
      1: { cellWidth: 30 },
      2: { cellWidth: 35 },
      3: { cellWidth: 35 },
      4: { cellWidth: 45 },
      5: { cellWidth: 35 },
    },
  });

  // License Disclaimer
  const afterLicenseTable = (
    doc as jsPDF & {
      lastAutoTable?: { finalY: number };
    }
  ).lastAutoTable?.finalY ?? 24;

  let disclaimerY = afterLicenseTable + 10;

  if (disclaimerY > doc.internal.pageSize.getHeight() - 25) {
    doc.addPage();
    disclaimerY = 20;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...darkColor);
  doc.text("License Review Notice", 14, disclaimerY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...mutedColor);

  const disclaimer =
    "License classifications are automated indicators based on retrieved package metadata. They are not legal advice or a determination of license compliance. Unknown or ambiguous license information should be reviewed manually.";

  const disclaimerLines = doc.splitTextToSize(
    disclaimer,
    pageWidth - 28
  );

  doc.text(disclaimerLines, 14, disclaimerY + 6);

  // Dependency Version Details
  doc.addPage();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...darkColor);
  doc.text("Dependency Version Details", 14, 18);

  const versionRows = scan.dependencies.map((dependency) => [
    dependency.package_name,
    dependency.ecosystem,
    dependency.declared_version,
    dependency.latest_version ?? "Not available",
    (dependency.outdated_status ?? "UNKNOWN").replaceAll("_", " "),
  ]);

  autoTable(doc, {
    startY: 24,
    head: [[
      "Package",
      "Ecosystem",
      "Declared Version",
      "Latest Version",
      "Outdated Status",
    ]],
    body:
      versionRows.length > 0
        ? versionRows
        : [["-", "-", "-", "-", "No version records."]],
    theme: "striped",
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
    },
    styles: {
      fontSize: 8,
      cellPadding: 3,
      overflow: "linebreak",
      valign: "middle",
    },
    columnStyles: {
      0: { cellWidth: 48 },
      1: { cellWidth: 30 },
      2: { cellWidth: 42 },
      3: { cellWidth: 42 },
      4: { cellWidth: 42 },
    },
  });

  // Version Analysis Notice
  const afterVersionTable = (
    doc as jsPDF & {
      lastAutoTable?: { finalY: number };
    }
  ).lastAutoTable?.finalY ?? 24;

  let versionNoticeY = afterVersionTable + 10;

  if (versionNoticeY > doc.internal.pageSize.getHeight() - 25) {
    doc.addPage();
    versionNoticeY = 20;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...darkColor);
  doc.text("Version Comparison Notice", 14, versionNoticeY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...mutedColor);

  const versionNotice =
    "Version comparisons use declared manifest versions and the latest versions reported by package registries. They do not confirm the actual installed versions. Review compatibility and release notes before upgrading dependencies.";

  doc.text(
    doc.splitTextToSize(versionNotice, pageWidth - 28),
    14,
    versionNoticeY + 6
  );

  // Vulnerability Findings
  doc.addPage();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...darkColor);
  doc.text("Vulnerability Findings", 14, 18);

  const findingRows = scan.dependencies.flatMap((dependency) =>
    dependency.findings.map((finding) => {
      const affectedVersions = (
        finding.affected_versions ?? []
      )
        .map(
          (version) => {
            const lastAffected = version.last_affected_version
              ? `; Last affected: ${version.last_affected_version}`
              : "";
            const limit = version.limit_version
              ? `; Range ends before: ${version.limit_version}`
              : "";
            return `Introduced: ${version.introduced_version ?? "Unknown"}; Fixed: ${version.fixed_version ?? "Not specified"}${lastAffected}${limit}`;
          }
        )
        .join("\n");

      const references = (finding.references ?? [])
        .map((reference) => reference.url)
        .join("\n");

      return [
        dependency.package_name,
        finding.vulnerability_id,
        finding.severity,
        finding.summary ?? "No summary available",
        affectedVersions || "-",
        references || "-",
      ];
    })
  );

  autoTable(doc, {
    startY: 24,
    head: [[
      "Package",
      "Vulnerability ID",
      "Severity",
      "Summary",
      "Affected Versions",
      "References",
    ]],
    body:
      findingRows.length > 0
        ? findingRows
        : [["-", "-", "-", "No vulnerability findings saved.", "-", "-"]],
    theme: "striped",
    headStyles: {
      fillColor: primaryColor,
      textColor: 255,
    },
    styles: {
      fontSize: 7,
      cellPadding: 3,
      overflow: "linebreak",
      valign: "top",
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 35 },
      2: { cellWidth: 20 },
      3: { cellWidth: 65 },
      4: { cellWidth: 45 },
      5: { cellWidth: 75 },
    },
  });

  // Page Footer
  const pageCount = doc.getNumberOfPages();

  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);

    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...mutedColor);

    doc.text(
      "Generated by DepGuard | Security analysis based on saved scan data",
      14,
      pageHeight - 8
    );

    doc.text(
      `Page ${page} of ${pageCount}`,
      pageWidth - 14,
      pageHeight - 8,
      { align: "right" }
    );
  }

  doc.save(`depguard-scan-${scan.id}.pdf`);
}
