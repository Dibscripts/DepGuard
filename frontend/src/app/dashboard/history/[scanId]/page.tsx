
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { exportScanToPDF } from "@/lib/export-pdf";

import {
  ArrowLeft,
  FileJson,
  FileText,
  ShieldCheck,
  AlertCircle,
  Package,
  ShieldAlert,
  Download,
  FileDown,
  Scale,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  RefreshCw,
  GitBranch,
  FileUp,
} from "lucide-react";

import { getScanHistoryDetail, getScanSbomUrl, type ScanHistoryDetail } from "@/lib/api";
import { SavedVulnerabilityCard } from "@/components/dashboard/saved-vulnerability-card";
import { exportScanToCSV } from "@/lib/export-csv";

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

function getStatusStyle(status: string) {
  switch (status.toUpperCase()) {
    case "COMPLETED":
    case "UP_TO_DATE":
      return "bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20";

    case "FAILED":
      return "bg-red-500/10 text-red-600 ring-1 ring-red-500/20";

    case "SKIPPED":
      return "bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20";

    case "OUTDATED":
      return "bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/20";

    case "UNKNOWN":
      return "bg-slate-500/10 text-slate-500 ring-1 ring-slate-500/20";

    default:
      return "bg-blue-500/10 text-blue-600 ring-1 ring-blue-500/20";
  }
}

function getLicenseCategoryStyle(category: string | null) {
  switch (category?.toUpperCase()) {
    case "PERMISSIVE":
      return "bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20";

    case "COPYLEFT":
      return "bg-red-500/10 text-red-600 ring-1 ring-red-500/20";

    case "WEAK_COPYLEFT":
      return "bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20";

    case "PROPRIETARY":
      return "bg-purple-500/10 text-purple-600 ring-1 ring-purple-500/20";

    default:
      return "bg-slate-500/10 text-slate-500 ring-1 ring-slate-500/20";
  }
}

function formatLicenseCategory(category: string | null) {
  return category ? category.replaceAll("_", " ") : "UNKNOWN";
}

function ScanDetailsContent() {
  const params = useParams<{ scanId: string }>();
  const scanId = Number(params.scanId);

  const [scan, setScan] = useState<ScanHistoryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadScanDetails() {
      if (!Number.isInteger(scanId) || scanId <= 0) {
        setError("Invalid scan ID.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getScanHistoryDetail(scanId);

        if (active) setScan(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load scan details."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadScanDetails();

    return () => {
      active = false;
    };
  }, [scanId]);

  if (loading) {
    return (
      <div
        role="status"
        className="rounded-xl border border-border bg-surface p-10 text-center text-sm text-muted"
      >
        <RefreshCw size={22} className="mx-auto mb-3 animate-spin text-primary" />
        Loading scan details...
      </div>
    );
  }

  if (error || !scan) {
    return (
      <div className="rounded-xl border border-border bg-surface p-8">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 text-danger" size={20} />

          <div>
            <h3 className="font-semibold text-foreground">
              Unable to load scan
            </h3>

            <p className="mt-2 text-sm text-muted">
              {error || "Scan not found."}
            </p>

            <Link
              href="/dashboard/history"
              className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:underline"
            >
              <ArrowLeft size={16} />
              Back to scan history
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const summary = scan.vulnerability_summary ?? {};

  // Vulnerability statistics
  const severityCards = [
    {
      label: "Critical",
      value: summary.critical ?? 0,
      color: "text-red-600",
      background: "bg-red-500/10",
      border: "border-red-500/20",
    },
    {
      label: "High",
      value: summary.high ?? 0,
      color: "text-orange-600",
      background: "bg-orange-500/10",
      border: "border-orange-500/20",
    },
    {
      label: "Medium",
      value: summary.medium ?? 0,
      color: "text-amber-600",
      background: "bg-amber-500/10",
      border: "border-amber-500/20",
    },
    {
      label: "Low",
      value: summary.low ?? 0,
      color: "text-blue-600",
      background: "bg-blue-500/10",
      border: "border-blue-500/20",
    },
    {
      label: "Unknown",
      value: summary.unknown ?? 0,
      color: "text-slate-500",
      background: "bg-slate-500/10",
      border: "border-slate-500/20",
    },
  ];

  const statisticCards = [
    {
      label: "Total dependencies",
      value: scan.total_dependencies,
      icon: Package,
      color: "text-blue-600",
      background: "bg-blue-500/10",
    },
    {
      label: "Scanned",
      value: scan.scanned_dependencies,
      icon: ShieldCheck,
      color: "text-emerald-600",
      background: "bg-emerald-500/10",
    },
    {
      label: "Skipped",
      value: scan.skipped_dependencies,
      icon: AlertCircle,
      color: "text-amber-600",
      background: "bg-amber-500/10",
    },
    {
      label: "Failed",
      value: scan.failed_dependencies,
      icon: ShieldAlert,
      color: "text-red-600",
      background: "bg-red-500/10",
    },
  ];

  // License statistics
  const licenseScanned = scan.dependencies.filter(
    (d) => d.license_status === "COMPLETED"
  ).length;

  const licenseSkipped = scan.dependencies.filter(
    (d) => d.license_status === "SKIPPED"
  ).length;

  const licenseFailed = scan.dependencies.filter(
    (d) => d.license_status === "FAILED"
  ).length;

  const licenseUnknown = scan.dependencies.filter(
    (d) =>
      d.license_status === "COMPLETED" &&
      (!d.license ||
        d.license === "UNKNOWN" ||
        !d.license_category ||
        d.license_category === "UNKNOWN")
  ).length;

  const licenseCategoryCounts = {
    permissive: scan.dependencies.filter(
      (d) => d.license_category === "PERMISSIVE"
    ).length,

    copyleft: scan.dependencies.filter(
      (d) => d.license_category === "COPYLEFT"
    ).length,

    weakCopyleft: scan.dependencies.filter(
      (d) => d.license_category === "WEAK_COPYLEFT"
    ).length,

    proprietary: scan.dependencies.filter(
      (d) => d.license_category === "PROPRIETARY"
    ).length,
  };

  const licenseStatisticCards = [
    {
      label: "License checked",
      value: licenseScanned,
      icon: CheckCircle2,
      color: "text-emerald-600",
      background: "bg-emerald-500/10",
    },
    {
      label: "Permissive",
      value: licenseCategoryCounts.permissive,
      icon: ShieldCheck,
      color: "text-blue-600",
      background: "bg-blue-500/10",
    },
    {
      label: "Copyleft",
      value: licenseCategoryCounts.copyleft,
      icon: Scale,
      color: "text-red-600",
      background: "bg-red-500/10",
    },
    {
      label: "Unknown",
      value: licenseUnknown,
      icon: HelpCircle,
      color: "text-slate-500",
      background: "bg-slate-500/10",
    },
  ];

  // Outdated dependency statistics
  const outdatedCounts = {
    outdated: scan.dependencies.filter(
      (d) => d.outdated_status === "OUTDATED"
    ).length,

    upToDate: scan.dependencies.filter(
      (d) => d.outdated_status === "UP_TO_DATE"
    ).length,

    skipped: scan.dependencies.filter(
      (d) => !d.outdated_status || d.outdated_status === "SKIPPED"
    ).length,

    failed: scan.dependencies.filter(
      (d) => d.outdated_status === "FAILED"
    ).length,

    unknown: scan.dependencies.filter(
      (d) => d.outdated_status === "UNKNOWN"
    ).length,
  };

  const outdatedStatisticCards = [
    {
      label: "Outdated",
      value: outdatedCounts.outdated,
      color: "text-orange-600",
      background: "bg-orange-500/10",
      icon: AlertCircle,
    },
    {
      label: "Up to date",
      value: outdatedCounts.upToDate,
      color: "text-emerald-600",
      background: "bg-emerald-500/10",
      icon: CheckCircle2,
    },
    {
      label: "Skipped",
      value: outdatedCounts.skipped,
      color: "text-amber-600",
      background: "bg-amber-500/10",
      icon: Clock,
    },
    {
      label: "Failed",
      value: outdatedCounts.failed,
      color: "text-red-600",
      background: "bg-red-500/10",
      icon: RefreshCw,
    },
  ];

  const isGithub = scan.source_type === "GITHUB";

  return (
    <div>
      {/* Back Navigation */}
      <Link
        href="/dashboard/history"
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} />
        Back to scan history
      </Link>

      {/* Scan Report Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-primary">
            <ShieldCheck size={20} />
            <span className="font-semibold">Scan Report</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Scan #{scan.id}
          </h1>

          <p className="mt-2 text-sm text-muted">
            Historical dependency security, license and version analysis.
          </p>
        </div>

        {/* Export buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => exportScanToCSV(scan)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-white transition-all duration-200 hover:bg-primary-hover hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Download size={17} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => exportScanToPDF(scan)}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition-all duration-200 hover:border-primary/30 hover:bg-surface-secondary hover:shadow-sm active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <FileDown size={17} />
            Export PDF
          </button>

          <a
            href={getScanSbomUrl(scan.id, "cyclonedx")}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <FileUp size={17} />
            CycloneDX JSON
          </a>

          <a
            href={getScanSbomUrl(scan.id, "spdx")}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-surface-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <FileUp size={17} />
            SPDX JSON
          </a>
        </div>
      </div>

      {/* Scan Information */}
      <div className="mt-6 rounded-xl border border-border bg-surface p-6 transition-shadow hover:shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              {isGithub ? (
                <GitBranch size={22} />
              ) : scan.filename === "package.json" ? (
                <FileJson size={22} />
              ) : (
                <FileText size={22} />
              )}
            </div>

            <div className="min-w-0">
              <h3 className="break-all font-semibold text-foreground">
                {scan.filename}
              </h3>

              <p className="mt-1 text-xs text-muted">
                {formatDate(scan.created_at)}
              </p>

              {isGithub && scan.repository_url && (
                <a
                  href={scan.repository_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex max-w-full items-center gap-1 break-all text-xs text-primary transition-colors hover:underline"
                >
                  <GitBranch size={13} className="shrink-0" />
                  {scan.repository_url}
                </a>
              )}

              {isGithub && scan.repository_branch && (
                <p className="mt-1 text-xs text-muted">
                  Branch: {scan.repository_branch}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary px-3 py-1 text-xs font-medium text-muted">
              {isGithub ? (
                <>
                  <GitBranch size={13} />
                  GitHub
                </>
              ) : (
                <>
                  <FileUp size={13} />
                  Upload
                </>
              )}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(scan.status)}`}
            >
              {scan.status.replaceAll("_", " ")}
            </span>
          </div>
        </div>
      </div>

      {/* Vulnerability Statistics */}
      <div className="mt-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Vulnerability Analysis
        </h2>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statisticCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted">
                    {item.label}
                  </p>

                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.background} ${item.color}`}
                  >
                    <Icon size={18} />
                  </span>
                </div>

                <p
                  className={`mt-3 text-2xl font-semibold tabular-nums ${item.color}`}
                >
                  {item.value.toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vulnerability Summary */}
      <div className="mt-8 rounded-xl border border-border bg-surface p-6">
        <h3 className="mb-5 font-semibold text-foreground">
          Vulnerability Summary
        </h3>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {severityCards.map((item) => (
            <div
              key={item.label}
              className={`rounded-lg border p-4 transition-colors hover:brightness-95 ${item.background} ${item.border}`}
            >
              <p className={`text-xs font-semibold ${item.color}`}>
                {item.label}
              </p>

              <p
                className={`mt-2 text-2xl font-bold tabular-nums ${item.color}`}
              >
                {item.value.toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* License Audit */}
      <div className="mt-8 rounded-xl border border-border bg-surface p-6">
        <div className="mb-6 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Scale size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-foreground">
              License Audit
            </h2>

            <p className="mt-1 text-xs text-muted">
              License metadata and classifications for scanned dependencies.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {licenseStatisticCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted">
                    {item.label}
                  </p>

                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.background} ${item.color}`}
                  >
                    <Icon size={16} />
                  </span>
                </div>

                <p
                  className={`mt-3 text-2xl font-semibold tabular-nums ${item.color}`}
                >
                  {item.value.toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-surface-secondary/50 p-4">
            <p className="text-xs text-muted">Weak Copyleft</p>

            <p className="mt-2 text-xl font-semibold text-amber-600">
              {licenseCategoryCounts.weakCopyleft}
            </p>
          </div>

          <div className="rounded-lg bg-surface-secondary/50 p-4">
            <p className="text-xs text-muted">Proprietary</p>

            <p className="mt-2 text-xl font-semibold text-purple-600">
              {licenseCategoryCounts.proprietary}
            </p>
          </div>

          <div className="rounded-lg bg-surface-secondary/50 p-4">
            <p className="text-xs text-muted">Skipped / Failed</p>

            <p className="mt-2 text-xl font-semibold text-amber-600">
              {licenseSkipped + licenseFailed}
            </p>
          </div>
        </div>

        {/* License Dependency List */}
        <div className="mt-6 border-t border-border pt-5">
          <h3 className="mb-4 text-sm font-semibold text-foreground">
            Dependency License Details
          </h3>

          {scan.dependencies.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No dependency license records found.
            </p>
          ) : (
            <div className="space-y-3">
              {scan.dependencies.map((dependency) => (
                <div
                  key={dependency.id}
                  className="rounded-lg border border-border p-4 transition-colors hover:bg-surface-secondary/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="break-all text-sm font-semibold text-foreground">
                        {dependency.package_name}
                      </h4>

                      <p className="mt-1 text-xs text-muted">
                        {dependency.ecosystem} · Version:{" "}
                        {dependency.declared_version}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(dependency.license_status)}`}
                    >
                      {dependency.license_status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <div>
                      <p className="text-xs text-muted">
                        License identifier
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold text-foreground">
                        {dependency.license || "UNKNOWN"}
                      </p>
                    </div>

                    <div className="hidden h-8 w-px bg-border sm:block" />

                    <div>
                      <p className="text-xs text-muted">
                        License category
                      </p>

                      <span
                        className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getLicenseCategoryStyle(dependency.license_category)}`}
                      >
                        {formatLicenseCategory(dependency.license_category)}
                      </span>
                    </div>
                  </div>

                  {dependency.license_status === "SKIPPED" && (
                    <p className="mt-3 text-xs text-amber-600">
                      License lookup was skipped because an exact package
                      version was unavailable.
                    </p>
                  )}

                  {dependency.license_status === "FAILED" && (
                    <p className="mt-3 flex items-center gap-2 text-xs text-red-600">
                      <XCircle size={14} />
                      License metadata could not be retrieved.
                    </p>
                  )}

                  {dependency.license_status === "COMPLETED" &&
                    (!dependency.license ||
                      dependency.license === "UNKNOWN" ||
                      !dependency.license_category ||
                      dependency.license_category === "UNKNOWN") && (
                      <p className="mt-3 flex items-center gap-2 text-xs text-amber-600">
                        <HelpCircle size={14} />
                        License information is missing or unrecognized and
                        requires manual review.
                      </p>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-5 text-xs leading-5 text-muted">
          License classifications are automated indicators based on retrieved
          package metadata. They are not legal advice or a determination of
          license compliance. Unknown or ambiguous license information should
          be reviewed manually.
        </p>
      </div>

      {/* Outdated Dependency Audit */}
      <div className="mt-8 rounded-xl border border-border bg-surface p-6">
        <div className="mb-6 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RefreshCw size={21} />
          </div>

          <div>
            <h2 className="font-semibold text-foreground">
              Outdated Dependency Analysis
            </h2>

            <p className="mt-1 text-xs text-muted">
              Comparison of declared dependency versions with the latest
              registry versions.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {outdatedStatisticCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted">
                    {item.label}
                  </p>

                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.background} ${item.color}`}
                  >
                    <Icon size={16} />
                  </span>
                </div>

                <p
                  className={`mt-3 text-2xl font-semibold tabular-nums ${item.color}`}
                >
                  {item.value.toLocaleString()}
                </p>
              </div>
            );
          })}
        </div>

        {outdatedCounts.unknown > 0 && (
          <p className="mt-3 text-xs text-muted">
            Unknown results: {outdatedCounts.unknown}
          </p>
        )}

        <div className="mt-6 border-t border-border pt-5">
          <h3 className="mb-4 text-sm font-semibold text-foreground">
            Dependency Version Details
          </h3>

          {scan.dependencies.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No dependency version records found.
            </p>
          ) : (
            <div className="space-y-3">
              {scan.dependencies.map((dependency) => (
                <div
                  key={dependency.id}
                  className="rounded-lg border border-border p-4 transition-colors hover:bg-surface-secondary/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="break-all text-sm font-semibold text-foreground">
                        {dependency.package_name}
                      </h4>

                      <p className="mt-1 text-xs text-muted">
                        {dependency.ecosystem}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(dependency.outdated_status || "SKIPPED")}`}
                    >
                      {(dependency.outdated_status || "SKIPPED").replaceAll(
                        "_",
                        " "
                      )}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-muted">
                        Declared version
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold text-foreground">
                        {dependency.declared_version}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted">
                        Latest available version
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold text-foreground">
                        {dependency.latest_version || "Not available"}
                      </p>
                    </div>
                  </div>

                  {dependency.outdated_status === "SKIPPED" && (
                    <p className="mt-3 text-xs text-amber-600">
                      Version comparison was skipped because an exact declared
                      version was unavailable.
                    </p>
                  )}

                  {dependency.outdated_status === "FAILED" && (
                    <p className="mt-3 text-xs text-red-600">
                      Latest package version could not be retrieved from the
                      registry.
                    </p>
                  )}

                  {dependency.outdated_status === "UNKNOWN" && (
                    <p className="mt-3 text-xs text-muted">
                      Version comparison could not be completed.
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="mt-5 text-xs leading-5 text-muted">
          Version comparisons use the declared manifest version and the latest
          registry version. They do not confirm the actual installed version.
          Review compatibility and release notes before upgrading dependencies.
        </p>
      </div>

      {/* Dependency Inventory */}
      <div className="mt-8 overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border p-5">
          <h3 className="font-semibold text-foreground">
            Dependency Inventory
          </h3>

          <p className="mt-1 text-xs text-muted">
            Dependencies and saved vulnerability findings from this scan.
          </p>
        </div>

        {scan.dependencies.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted">
            No dependency records found.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {scan.dependencies.map((dependency) => (
              <div key={dependency.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="break-all font-semibold text-foreground">
                      {dependency.package_name}
                    </h4>

                    <p className="mt-1 text-xs text-muted">
                      {dependency.ecosystem} · Version:{" "}
                      {dependency.declared_version}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(dependency.scan_status)}`}
                  >
                    {dependency.scan_status}
                  </span>
                </div>

                <p className="mt-3 text-xs text-muted">
                  {dependency.total_vulnerabilities} vulnerability findings
                </p>

                {dependency.findings.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {dependency.findings.map((finding, index) => (
                      <SavedVulnerabilityCard
                        key={`${finding.vulnerability_id}-${index}`}
                        finding={finding}
                        packageName={dependency.package_name}
                        ecosystem={dependency.ecosystem}
                        currentVersion={dependency.declared_version}
                      />
                    ))}
                  </div>
                )}

                {dependency.scan_status === "COMPLETED" &&
                  dependency.findings.length === 0 && (
                    <p className="mt-3 text-xs text-emerald-600">
                      No vulnerability findings were saved for this
                      dependency.
                    </p>
                  )}

                {dependency.scan_status !== "COMPLETED" && (
                  <p className="mt-3 text-xs text-muted">
                    {dependency.scan_status === "SKIPPED"
                      ? "This dependency was skipped because its declared version was not exact."
                      : "This dependency could not be analyzed successfully."}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ScanDetailsPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          className="rounded-xl border border-border bg-surface p-10 text-center text-sm text-muted"
        >
          Loading scan details...
        </div>
      }
    >
      <ScanDetailsContent />
    </Suspense>
  );
}
