"use client";

import {
  Fragment,
  Suspense,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  FolderKanban,
  ScanSearch,
  ShieldAlert,
  Package,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  FileText,
  GitBranch,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react";

import {
  getProject,
  getProjectSummary,
  getProjectScans,
  getProjectRiskTrend,
  getScanHistoryDetail,
  compareProjectScans,
  type Project,
  type ProjectSummary,
  type ScanHistoryItem,
  type ScanHistoryDetail,
  type SavedScanDependency,
  type ProjectScanComparison,
  type ProjectRiskTrendPoint,
} from "@/lib/api";

import { StatCard } from "@/components/dashboard/stat-card";
import { ProjectRiskTrend } from "@/components/projects/project-risk-trend";
import { RemediationGuidance } from "@/components/dashboard/remediation-guidance";
import { exportProjectRiskTrendCsv } from "@/lib/export-project-report";
import ProjectActions from "./project-actions";

// ==============================
// Types
// ==============================

type ProjectTab = "OVERVIEW" | "HISTORY" | "DEPENDENCIES";

interface ProjectDetailsPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

interface ProjectData {
  project: Project;
  summary: ProjectSummary;
  scans: ScanHistoryItem[];
  latestScanDetail: ScanHistoryDetail | null;
  riskTrend: ProjectRiskTrendPoint[];
}

// ==============================
// Helper Functions
// ==============================

function formatDate(value: string | null | undefined): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getScanStatus(status: string | undefined) {
  switch (status?.toUpperCase()) {
    case "COMPLETED":
      return {
        label: "Completed",
        className: "bg-emerald-500/10 text-emerald-600",
        icon: CheckCircle2,
      };

    case "FAILED":
      return {
        label: "Failed",
        className: "bg-danger/10 text-danger",
        icon: XCircle,
      };

    case "PARTIAL":
    case "PARTIALLY_COMPLETED":
      return {
        label: "Partial",
        className: "bg-warning/10 text-warning",
        icon: AlertTriangle,
      };

    case "RUNNING":
    case "IN_PROGRESS":
      return {
        label: "Running",
        className: "bg-primary/10 text-primary",
        icon: Loader2,
      };

    default:
      return {
        label: status || "Unknown",
        className: "bg-surface-secondary text-muted",
        icon: Clock,
      };
  }
}

function getSeverityCount(
  summary: Record<string, number> | null | undefined,
  severity: string,
): number {
  if (!summary) return 0;

  const key = Object.keys(summary).find(
    (item) => item.toLowerCase() === severity.toLowerCase(),
  );

  return key ? Number(summary[key]) || 0 : 0;
}

function getTotalFindings(
  summary: Record<string, number> | null | undefined,
): number {
  if (!summary) return 0;

  const totalKey = Object.keys(summary).find(
    (key) => key.toLowerCase() === "total",
  );

  if (totalKey) return Number(summary[totalKey]) || 0;

  return (
    getSeverityCount(summary, "critical") +
    getSeverityCount(summary, "high") +
    getSeverityCount(summary, "medium") +
    getSeverityCount(summary, "low") +
    getSeverityCount(summary, "unknown")
  );
}

function getLicenseLabel(license: string | null): string {
  if (!license || !license.trim()) return "Unknown";

  return license.trim();
}

function getOutdatedLabel(status: string | null | undefined): string {
  switch (status?.toUpperCase()) {
    case "OUTDATED":
      return "Outdated";
    case "UP_TO_DATE":
      return "Up to date";
    case "SKIPPED":
      return "Skipped";
    case "FAILED":
      return "Failed";
    default:
      return "Unknown";
  }
}

function getOutdatedClass(status: string | null | undefined): string {
  switch (status?.toUpperCase()) {
    case "OUTDATED":
      return "bg-warning/10 text-warning";
    case "UP_TO_DATE":
      return "bg-emerald-500/10 text-emerald-600";
    case "FAILED":
      return "bg-danger/10 text-danger";
    default:
      return "bg-surface-secondary text-muted";
  }
}

// ==============================
// Loading State
// ==============================

function ProjectDetailsFallback() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-48 animate-pulse rounded bg-surface-secondary" />

      <div className="h-20 animate-pulse rounded-xl bg-surface-secondary" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-32 animate-pulse rounded-xl bg-surface-secondary"
          />
        ))}
      </div>

      <div className="h-64 animate-pulse rounded-xl bg-surface-secondary" />
    </div>
  );
}

// ==============================
// Main Project Details Content
// ==============================

function ProjectDetailsContent({ params }: ProjectDetailsPageProps) {
  const { projectId } = use(params);
  const parsedProjectId = Number(projectId);

  const [data, setData] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ProjectTab>("OVERVIEW");

  const [dependencySearch, setDependencySearch] = useState("");
  const [ecosystemFilter, setEcosystemFilter] = useState("ALL");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [vulnerabilityFilter, setVulnerabilityFilter] = useState("ALL");
  const [updateFilter, setUpdateFilter] = useState("ALL");
  const [scanStatusFilter, setScanStatusFilter] = useState("ALL");
  const [expandedDependencies, setExpandedDependencies] = useState<Set<number>>(
    () => new Set(),
  );

  const [historySearch, setHistorySearch] = useState("");
  const [historyStatusFilter, setHistoryStatusFilter] = useState("ALL");
  const [historySourceFilter, setHistorySourceFilter] = useState("ALL");
  const [comparisonBaseId, setComparisonBaseId] = useState("");
  const [comparisonTargetId, setComparisonTargetId] = useState("");
  const [comparison, setComparison] = useState<ProjectScanComparison | null>(null);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [comparisonError, setComparisonError] = useState("");

  // ==============================
  // Load Project Data
  // ==============================

  const loadProjectData = useCallback(async () => {
    if (!Number.isInteger(parsedProjectId) || parsedProjectId <= 0) {
      setError("Invalid project ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [projectResult, summaryResult, scansResult, riskTrendResult] =
        await Promise.allSettled([
          getProject(parsedProjectId),
          getProjectSummary(parsedProjectId),
          getProjectScans(parsedProjectId),
          getProjectRiskTrend(parsedProjectId),
        ]);

      if (projectResult.status === "rejected") {
        throw projectResult.reason;
      }

      if (summaryResult.status === "rejected") {
        throw summaryResult.reason;
      }

      if (scansResult.status === "rejected") {
        throw scansResult.reason;
      }

      const project = projectResult.value;
      const summary = summaryResult.value;
      const scans = scansResult.value;

      let latestScanDetail: ScanHistoryDetail | null = null;

      const latestCompletedScanId = summary.latest_completed_scan?.id;

      if (latestCompletedScanId) {
        try {
          latestScanDetail = await getScanHistoryDetail(latestCompletedScanId);
        } catch {
          // Project information remains available if scan details fail.
        }
      }

      setData({
        project,
        summary,
        scans,
        latestScanDetail,
        riskTrend: riskTrendResult.status === "fulfilled" ? riskTrendResult.value : [],
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load project details.",
      );
    } finally {
      setLoading(false);
    }
  }, [parsedProjectId]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadProjectData();
    });
  }, [loadProjectData]);

  useEffect(() => {
    const refreshWhenActive = () => {
      if (document.visibilityState === "visible") {
        void loadProjectData();
      }
    };

    window.addEventListener("focus", refreshWhenActive);
    document.addEventListener("visibilitychange", refreshWhenActive);

    return () => {
      window.removeEventListener("focus", refreshWhenActive);
      document.removeEventListener("visibilitychange", refreshWhenActive);
    };
  }, [loadProjectData]);

  // ==============================
  // Dependency Data
  // ==============================

  const dependencies = useMemo(
    () => data?.latestScanDetail?.dependencies ?? [],
    [data],
  );

  const filteredDependencies = useMemo(() => {
    const query = dependencySearch.trim().toLowerCase();

    return dependencies.filter((dependency) => {
      const matchesSearch =
        !query ||
        dependency.package_name.toLowerCase().includes(query) ||
        dependency.ecosystem.toLowerCase().includes(query) ||
        dependency.declared_version.toLowerCase().includes(query) ||
        (dependency.license ?? "").toLowerCase().includes(query) ||
        dependency.findings.some((finding) =>
          `${finding.vulnerability_id} ${finding.summary ?? ""} ${finding.severity} ${(finding.aliases ?? []).join(" ")}`
            .toLowerCase()
            .includes(query),
        );

      const matchesEcosystem = ecosystemFilter === "ALL" ||
        dependency.ecosystem.toUpperCase() === ecosystemFilter;
      const matchesSeverity = severityFilter === "ALL" ||
        dependency.findings.some((finding) => finding.severity.toUpperCase() === severityFilter);
      const matchesVulnerability = vulnerabilityFilter === "ALL" ||
        (vulnerabilityFilter === "VULNERABLE" ? dependency.vulnerable : !dependency.vulnerable);
      const matchesUpdate = updateFilter === "ALL" ||
        dependency.outdated_status.toUpperCase() === updateFilter;
      const matchesScanStatus = scanStatusFilter === "ALL" ||
        dependency.scan_status.toUpperCase() === scanStatusFilter;

      return matchesSearch && matchesEcosystem && matchesSeverity &&
        matchesVulnerability && matchesUpdate && matchesScanStatus;
    });
  }, [dependencies, dependencySearch, ecosystemFilter, severityFilter,
    vulnerabilityFilter, updateFilter, scanStatusFilter]);

  // ==============================
  // Project Scan History
  // ==============================

  const filteredScans = useMemo(() => {
    const query = historySearch.trim().toLowerCase();

    return (data?.scans ?? []).filter((scan) => {
      const status = scan.status?.toUpperCase() ?? "UNKNOWN";
      const source = scan.source_type?.toUpperCase() ?? "UPLOAD";
      const matchesSearch =
        !query ||
        scan.filename.toLowerCase().includes(query) ||
        (scan.repository_url ?? "").toLowerCase().includes(query) ||
        String(scan.id).includes(query);
      const isPartial = ["PARTIAL", "PARTIALLY_COMPLETED"].includes(status);
      const matchesStatus =
        historyStatusFilter === "ALL" ||
        (historyStatusFilter === "PARTIAL" && isPartial) ||
        (historyStatusFilter === "COMPLETED" && status === "COMPLETED") ||
        (historyStatusFilter === "FAILED" && status === "FAILED") ||
        (historyStatusFilter === "RUNNING" && ["RUNNING", "IN_PROGRESS"].includes(status)) ||
        (historyStatusFilter === "OTHER" && !["COMPLETED", "FAILED", "PARTIAL", "PARTIALLY_COMPLETED", "RUNNING", "IN_PROGRESS"].includes(status));
      const matchesSource =
        historySourceFilter === "ALL" || source === historySourceFilter;

      return matchesSearch && matchesStatus && matchesSource;
    });
  }, [data?.scans, historySearch, historyStatusFilter, historySourceFilter]);

  const comparableScans = useMemo(
    () => (data?.scans ?? []).filter((scan) => scan.status?.toUpperCase() === "COMPLETED"),
    [data?.scans],
  );
  const selectedBaseScanId = comparableScans.some((scan) => String(scan.id) === comparisonBaseId)
    ? comparisonBaseId
    : String(comparableScans[1]?.id ?? "");
  const selectedTargetScanId = comparableScans.some((scan) => String(scan.id) === comparisonTargetId)
    ? comparisonTargetId
    : String(comparableScans[0]?.id ?? "");

  async function handleCompareScans() {
    const baseId = Number(selectedBaseScanId);
    const targetId = Number(selectedTargetScanId);
    if (!baseId || !targetId || baseId === targetId) {
      setComparisonError("Choose two different completed scans.");
      setComparison(null);
      return;
    }

    try {
      setComparisonLoading(true);
      setComparisonError("");
      setComparison(await compareProjectScans(parsedProjectId, baseId, targetId));
    } catch (err) {
      setComparison(null);
      setComparisonError(err instanceof Error ? err.message : "Unable to compare scans.");
    } finally {
      setComparisonLoading(false);
    }
  }

  const historySummary = useMemo(() => {
    const allScans = data?.scans ?? [];
    return {
      total: allScans.length,
      completed: allScans.filter((scan) => scan.status?.toUpperCase() === "COMPLETED").length,
      partial: allScans.filter((scan) => ["PARTIAL", "PARTIALLY_COMPLETED"].includes(scan.status?.toUpperCase() ?? "")).length,
      failed: allScans.filter((scan) => scan.status?.toUpperCase() === "FAILED").length,
      running: allScans.filter((scan) => ["RUNNING", "IN_PROGRESS"].includes(scan.status?.toUpperCase() ?? "")).length,
    };
  }, [data?.scans]);

  // ==============================
  // License Statistics
  // ==============================

  const licenseStats = useMemo(() => {
    const counts = new Map<string, number>();

    dependencies.forEach((dependency) => {
      if (dependency.license_status.toUpperCase() !== "COMPLETED") {
        return;
      }

      const license = getLicenseLabel(dependency.license);
      counts.set(license, (counts.get(license) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [dependencies]);

  // ==============================
  // Outdated Statistics
  // ==============================

  const outdatedCount = dependencies.filter(
    (dependency) => dependency.outdated_status.toUpperCase() === "OUTDATED",
  ).length;

  const upToDateCount = dependencies.filter(
    (dependency) => dependency.outdated_status.toUpperCase() === "UP_TO_DATE",
  ).length;

  const latestScan = data?.summary.latest_scan;
  const latestCompletedScan = data?.summary.latest_completed_scan;

  const latestScanCompleted = Boolean(latestCompletedScan);

  const vulnerabilitySummary = latestCompletedScan?.vulnerability_summary;

  const totalFindings = getTotalFindings(vulnerabilitySummary);

  const critical = getSeverityCount(vulnerabilitySummary, "critical");
  const high = getSeverityCount(vulnerabilitySummary, "high");
  const medium = getSeverityCount(vulnerabilitySummary, "medium");
  const low = getSeverityCount(vulnerabilitySummary, "low");
  const unknown = getSeverityCount(vulnerabilitySummary, "unknown");

  // ==============================
  // Loading UI
  // ==============================

  if (loading) {
    return <ProjectDetailsFallback />;
  }

  // ==============================
  // Error UI
  // ==============================

  if (error || !data) {
    return (
      <div className="rounded-xl border border-danger/30 bg-surface p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle size={22} className="mt-0.5 shrink-0 text-danger" />

          <div className="flex-1">
            <h2 className="font-semibold text-foreground">
              Unable to load project
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted">
              {error ?? "Project information is unavailable."}
            </p>

            <button
              type="button"
              onClick={loadProjectData}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary"
            >
              <RefreshCw size={15} />
              Try again
            </button>

            <Link
              href="/dashboard/projects"
              className="ml-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-hover"
            >
              <ArrowLeft size={15} />
              Back to Projects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ==============================
  // Project Information
  // ==============================

  const { project, summary, scans, riskTrend } = data;

  const tabs: {
    label: string;
    value: ProjectTab;
    icon: typeof FolderKanban;
  }[] = [
    {
      label: "Overview",
      value: "OVERVIEW",
      icon: FolderKanban,
    },
    {
      label: "Scan History",
      value: "HISTORY",
      icon: Clock,
    },
    {
      label: "Dependencies",
      value: "DEPENDENCIES",
      icon: Package,
    },
  ];

  return (
    <div className="space-y-7">
      {/* Back Navigation */}
      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} />
        Back to Projects
      </Link>

      {/* Project Header */}
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FolderKanban size={24} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-muted">
                Project
              </p>

              <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {project.name}
              </h1>

              {project.description && (
                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                  {project.description}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} />
                  Created {formatDate(project.created_at)}
                </span>

                {project.repository_url && (
                  <a
                    href={project.repository_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-1.5 transition-colors hover:text-primary"
                  >
                    <GitBranch size={14} />
                    <span className="max-w-[220px] truncate">
                      GitHub Repository
                    </span>
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {!project.is_archived && (
              <Link
                href={`/dashboard/scans?projectId=${project.id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <ScanSearch size={16} />
                {summary.total_scans > 0 ? "Rescan Project" : "Scan Project"}
              </Link>
            )}

            <ProjectActions project={project} onUpdated={loadProjectData} />

            <span
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                project.is_archived
                  ? "bg-surface-secondary text-muted"
                  : "bg-emerald-500/10 text-emerald-600"
              }`}
            >
              {project.is_archived ? "Archived" : "Active Project"}
            </span>
          </div>
        </div>
      </section>

      {/* Project Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Scans"
          value={summary.total_scans}
          description="Scans associated with this project"
          icon={ScanSearch}
          iconColor="text-primary"
        />

        <StatCard
          title="Dependencies"
          value={latestScanCompleted ? dependencies.length : 0}
          description="From the latest completed scan"
          icon={Package}
          iconColor="text-primary"
        />

        <StatCard
          title="Vulnerability Findings"
          value={totalFindings}
          description={
            latestScanCompleted
              ? "From the latest completed scan"
              : "No current completed scan"
          }
          icon={ShieldAlert}
          iconColor="text-danger"
          valueColor="text-danger"
        />

        <StatCard
          title="Outdated Packages"
          value={latestScanCompleted ? outdatedCount : 0}
          description="From the latest completed scan"
          icon={RefreshCw}
          iconColor="text-warning"
          valueColor="text-warning"
        />
      </section>

      {/* Latest Scan Status */}
      {latestScan && (
        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Latest Scan
              </p>

              <p className="mt-1 text-xs text-muted">
                {formatDateTime(latestScan.created_at)}
              </p>
            </div>

            {(() => {
              const status = getScanStatus(latestScan.status);
              const StatusIcon = status.icon;

              return (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${status.className}`}
                >
                  <StatusIcon size={14} />
                  {status.label}
                </span>
              );
            })()}
          </div>

          {!latestScanCompleted && (
            <div
              role="status"
              className="mt-4 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-muted"
            >
              <AlertTriangle
                size={17}
                className="mt-0.5 shrink-0 text-warning"
              />

              <p>
                The latest scan did not complete successfully. Findings from
                previous scans are not displayed as current results.
              </p>
            </div>
          )}
        </section>
      )}

      {/* Tabs */}
      <section>
        <div className="flex gap-1 overflow-x-auto border-b border-border">
          {tabs.map((tab) => {
            const TabIcon = tab.icon;
            const active = activeTab === tab.value;

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveTab(tab.value)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                <TabIcon size={16} />
                {tab.label}

                {tab.value === "HISTORY" && (
                  <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-[10px]">
                    {scans.length}
                  </span>
                )}

                {tab.value === "DEPENDENCIES" && (
                  <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-[10px]">
                    {dependencies.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ============================== */}
        {/* Overview Tab */}
        {/* ============================== */}

        {activeTab === "OVERVIEW" && (
          <div className="space-y-6 pt-6">
            {!latestScan ? (
              <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
                <ScanSearch size={34} className="mx-auto text-muted" />

                <h3 className="mt-4 font-semibold text-foreground">
                  No scans yet
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  This project does not have any associated scans yet. Start by
                  scanning a dependency manifest or repository.
                </p>

                <Link
                  href={`/dashboard/scans?projectId=${project.id}`}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  <ScanSearch size={16} />
                  Go to New Scan
                </Link>
              </div>
            ) : !latestScanCompleted ? (
              <div className="rounded-xl border border-warning/30 bg-surface p-6">
                <div className="flex items-start gap-3">
                  <AlertTriangle size={22} className="mt-0.5 text-warning" />

                  <div>
                    <h3 className="font-semibold text-foreground">
                      Latest scan results unavailable
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-muted">
                      The latest scan status is {latestScan.status}. Current
                      vulnerability, license and outdated package statistics are
                      unavailable until a scan completes.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <ProjectRiskTrend
                  data={riskTrend}
                  onExport={() => exportProjectRiskTrendCsv(project.name, riskTrend)}
                />

                {/* Severity Overview */}
                <div className="rounded-xl border border-border bg-surface p-5 sm:p-6">
                  <div className="mb-5">
                    <h2 className="font-semibold text-foreground">
                      Vulnerability Overview
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                      Findings from the latest completed scan
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {[
                      {
                        label: "Critical",
                        value: critical,
                        color: "text-danger",
                        background: "bg-danger/10",
                      },
                      {
                        label: "High",
                        value: high,
                        color: "text-warning",
                        background: "bg-warning/10",
                      },
                      {
                        label: "Medium",
                        value: medium,
                        color: "text-foreground",
                        background: "bg-surface-secondary",
                      },
                      {
                        label: "Low",
                        value: low,
                        color: "text-emerald-600",
                        background: "bg-emerald-500/10",
                      },
                      {
                        label: "Unknown",
                        value: unknown,
                        color: "text-muted",
                        background: "bg-surface-secondary",
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-lg border border-border p-4"
                      >
                        <p className="text-xs font-medium text-muted">
                          {item.label}
                        </p>

                        <p
                          className={`mt-3 text-2xl font-semibold ${item.color}`}
                        >
                          {item.value}
                        </p>

                        <div
                          className={`mt-3 h-1.5 rounded-full ${item.background}`}
                        />
                      </div>
                    ))}
                  </div>

                  {totalFindings === 0 && (
                    <div className="mt-5 flex items-center gap-2 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-600">
                      <ShieldCheck size={17} />
                      No vulnerability findings were returned by this scan.
                    </div>
                  )}
                </div>

                {/* License and Outdated Overview */}
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="rounded-xl border border-border bg-surface p-5">
                    <div className="flex items-center gap-2">
                      <FileText size={19} className="text-primary" />

                      <h2 className="font-semibold text-foreground">
                        License Distribution
                      </h2>
                    </div>

                    <p className="mt-1 text-xs text-muted">
                      Successfully identified licenses
                    </p>

                    {licenseStats.length === 0 ? (
                      <p className="mt-6 text-sm text-muted">
                        No completed license information is available.
                      </p>
                    ) : (
                      <div className="mt-5 space-y-4">
                        {licenseStats.slice(0, 6).map((license) => (
                          <div key={license.name}>
                            <div className="mb-1.5 flex items-center justify-between gap-3">
                              <span className="truncate text-sm text-foreground">
                                {license.name}
                              </span>

                              <span className="shrink-0 text-xs font-medium text-muted">
                                {license.count}
                              </span>
                            </div>

                            <div className="h-2 overflow-hidden rounded-full bg-surface-secondary">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{
                                  width: `${
                                    (license.count /
                                      Math.max(
                                        1,
                                        licenseStats.reduce(
                                          (sum, item) => sum + item.count,
                                          0,
                                        ),
                                      )) *
                                    100
                                  }%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-5">
                    <div className="flex items-center gap-2">
                      <RefreshCw size={19} className="text-primary" />

                      <h2 className="font-semibold text-foreground">
                        Package Update Status
                      </h2>
                    </div>

                    <p className="mt-1 text-xs text-muted">
                      Version comparison results
                    </p>

                    <div className="mt-6 space-y-5">
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-sm text-foreground">
                            Up to date
                          </span>

                          <span className="text-sm font-semibold text-emerald-600">
                            {upToDateCount}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-surface-secondary">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{
                              width: `${
                                dependencies.length
                                  ? (upToDateCount / dependencies.length) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-sm text-foreground">
                            Outdated
                          </span>

                          <span className="text-sm font-semibold text-warning">
                            {outdatedCount}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-surface-secondary">
                          <div
                            className="h-full rounded-full bg-warning"
                            style={{
                              width: `${
                                dependencies.length
                                  ? (outdatedCount / dependencies.length) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="border-t border-border pt-4">
                        <p className="text-xs text-muted">
                          {dependencies.length} dependencies in the latest
                          completed scan.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Latest Scan Information */}
                <div className="rounded-xl border border-border bg-surface p-5">
                  <h2 className="font-semibold text-foreground">
                    Latest Scan Summary
                  </h2>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <p className="text-xs text-muted">Total Dependencies</p>
                      <p className="mt-1 text-lg font-semibold text-foreground">
                        {latestCompletedScan?.total_dependencies ?? 0}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted">Scanned</p>
                      <p className="mt-1 text-lg font-semibold text-foreground">
                        {latestCompletedScan?.scanned_dependencies ?? 0}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted">Skipped</p>
                      <p className="mt-1 text-lg font-semibold text-foreground">
                        {latestCompletedScan?.skipped_dependencies ?? 0}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted">Failed</p>
                      <p className="mt-1 text-lg font-semibold text-foreground">
                        {latestCompletedScan?.failed_dependencies ?? 0}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ============================== */}
        {/* Scan History Tab */}
        {/* ============================== */}

        {activeTab === "HISTORY" && (
          <div className="space-y-5 pt-6">
            <div>
              <h2 className="font-semibold text-foreground">
                Project Scan History
              </h2>
              <p className="mt-1 text-xs text-muted">
                Search, filter, and open reports for scans associated with this project.
              </p>
            </div>

            {/* Scan history summary */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {[
                { label: "Total Scans", value: historySummary.total },
                { label: "Completed", value: historySummary.completed },
                { label: "Partial", value: historySummary.partial },
                { label: "Failed", value: historySummary.failed },
                { label: "Running", value: historySummary.running },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-xs text-muted">{item.label}</p>
                  <p className="mt-1 text-2xl font-semibold text-foreground">{item.value}</p>
                </div>
              ))}
            </div>

            {scans.length > 0 && (
              <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground">Compare completed scans</h3>
                    <p className="mt-1 text-xs leading-5 text-muted">
                      Review dependency changes and vulnerability movement between two saved project scans.
                    </p>
                  </div>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                    {comparableScans.length} completed scans available
                  </span>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
                  <label className="block text-xs font-medium text-muted">
                    Compare from
                    <select
                      value={selectedBaseScanId}
                      onChange={(event) => {
                        setComparisonBaseId(event.target.value);
                        setComparison(null);
                      }}
                      disabled={comparableScans.length < 2}
                      className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50"
                    >
                      {comparableScans.map((scan) => (
                        <option key={scan.id} value={scan.id}>
                          Scan #{scan.id} · {formatDateTime(scan.created_at)} · {scan.total_dependencies} deps
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-medium text-muted">
                    Compare to
                    <select
                      value={selectedTargetScanId}
                      onChange={(event) => {
                        setComparisonTargetId(event.target.value);
                        setComparison(null);
                      }}
                      disabled={comparableScans.length < 2}
                      className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary disabled:opacity-50"
                    >
                      {comparableScans.map((scan) => (
                        <option key={scan.id} value={scan.id}>
                          Scan #{scan.id} · {formatDateTime(scan.created_at)} · {scan.total_dependencies} deps
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={handleCompareScans}
                    disabled={comparableScans.length < 2 || comparisonLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {comparisonLoading ? <Loader2 size={16} className="animate-spin" /> : <GitBranch size={16} />}
                    {comparisonLoading ? "Comparing..." : "Compare scans"}
                  </button>
                </div>

                {comparableScans.length < 2 && (
                  <p className="mt-3 text-xs text-muted">A second completed project scan is needed before a comparison can be made.</p>
                )}
                {comparisonError && <p role="alert" className="mt-3 text-sm text-danger">{comparisonError}</p>}

                {comparison && (
                  <div className="mt-5 border-t border-border pt-5">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                      {[
                        { label: "Added", value: comparison.summary.dependencies_added, color: "text-emerald-600" },
                        { label: "Removed", value: comparison.summary.dependencies_removed, color: "text-danger" },
                        { label: "Changed", value: comparison.summary.dependencies_changed, color: "text-primary" },
                        { label: "Vulnerabilities added", value: comparison.summary.vulnerabilities_added, color: "text-danger" },
                        { label: "Resolved", value: comparison.summary.vulnerabilities_resolved, color: "text-emerald-600" },
                      ].map((item) => (
                        <div key={item.label} className="rounded-lg border border-border bg-surface-secondary/40 p-3">
                          <p className="text-[11px] leading-4 text-muted">{item.label}</p>
                          <p className={`mt-1 text-xl font-semibold tabular-nums ${item.color}`}>{item.value}</p>
                        </div>
                      ))}
                    </div>

                    {comparison.changes.length === 0 ? (
                      <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-700">
                        No dependency changes were found between these scans.
                      </div>
                    ) : (
                      <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                        <table className="w-full min-w-[720px] text-left text-sm">
                          <thead className="bg-surface-secondary text-xs text-muted">
                            <tr>
                              <th className="px-4 py-3 font-medium">Change</th>
                              <th className="px-4 py-3 font-medium">Package</th>
                              <th className="px-4 py-3 font-medium">Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {comparison.changes.map((change) => {
                              const before = change.before;
                              const after = change.after;
                              const badge = change.type === "ADDED"
                                ? "bg-emerald-500/10 text-emerald-700"
                                : change.type === "REMOVED"
                                  ? "bg-danger/10 text-danger"
                                  : "bg-primary/10 text-primary";
                              const details = change.type === "ADDED"
                                ? [`Added at ${after?.version ?? "unknown version"}`, ...(after?.vulnerabilities.map((item) => `Vulnerability: ${item.id} (${item.severity})`) ?? [])]
                                : change.type === "REMOVED"
                                  ? [`Removed from inventory at ${before?.version ?? "unknown version"}`]
                                  : change.changed_fields.map((field) => {
                                      if (field === "version") return `Version: ${before?.version} → ${after?.version}`;
                                      if (field === "license") return `License: ${before?.license ?? "Unknown"} → ${after?.license ?? "Unknown"}`;
                                      if (field === "license_status") return `License check: ${before?.license_status} → ${after?.license_status}`;
                                      if (field === "outdated_status" || field === "latest_version") return `Update: ${before?.outdated_status} → ${after?.outdated_status}${after?.latest_version ? ` (latest ${after.latest_version})` : ""}`;
                                      if (field === "vulnerabilities") return `Findings: ${before?.vulnerabilities.map((item) => `${item.id} (${item.severity})`).join(", ") || "none"} → ${after?.vulnerabilities.map((item) => `${item.id} (${item.severity})`).join(", ") || "none"}`;
                                      if (field === "vulnerable") return `Vulnerable: ${before?.vulnerable ? "Yes" : "No"} → ${after?.vulnerable ? "Yes" : "No"}`;
                                      return `Scan status: ${before?.scan_status} → ${after?.scan_status}`;
                                    });
                              return (
                                <tr key={`${change.type}-${change.ecosystem}-${change.package_name}`}>
                                  <td className="px-4 py-3 align-top">
                                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${badge}`}>{change.type}</span>
                                  </td>
                                  <td className="px-4 py-3 align-top">
                                    <p className="font-medium text-foreground">{change.package_name}</p>
                                    <p className="mt-1 text-xs text-muted">{change.ecosystem}</p>
                                  </td>
                                  <td className="px-4 py-3 align-top text-xs leading-5 text-muted">
                                    {details.map((detail, index) => <p key={`${change.package_name}-${index}`}>{detail}</p>)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {scans.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
                <Clock size={32} className="mx-auto text-muted" />
                <h3 className="mt-4 font-semibold text-foreground">No scan history</h3>
                <p className="mt-2 text-sm text-muted">
                  Scans associated with this project will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="relative md:col-span-1">
                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      type="search"
                      value={historySearch}
                      onChange={(event) => setHistorySearch(event.target.value)}
                      placeholder="Search file, repository, or scan ID..."
                      className="w-full rounded-lg border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-primary"
                    />
                  </div>
                  <select
                    value={historyStatusFilter}
                    onChange={(event) => setHistoryStatusFilter(event.target.value)}
                    className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                    aria-label="Filter scans by status"
                  >
                    <option value="ALL">All statuses</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="PARTIAL">Partial</option>
                    <option value="FAILED">Failed</option>
                    <option value="RUNNING">Running</option>
                    <option value="OTHER">Other / Unknown</option>
                  </select>
                  <select
                    value={historySourceFilter}
                    onChange={(event) => setHistorySourceFilter(event.target.value)}
                    className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                    aria-label="Filter scans by source"
                  >
                    <option value="ALL">All sources</option>
                    <option value="UPLOAD">File Upload</option>
                    <option value="GITHUB">GitHub Repository</option>
                  </select>
                </div>

                <div className="overflow-x-auto rounded-xl border border-border bg-surface">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="border-b border-border bg-surface-secondary">
                      <tr>
                        <th className="px-5 py-4 font-medium text-muted">Scan Source</th>
                        <th className="px-5 py-4 font-medium text-muted">Date</th>
                        <th className="px-5 py-4 font-medium text-muted">Dependencies</th>
                        <th className="px-5 py-4 font-medium text-muted">Scanned / Skipped / Failed</th>
                        <th className="px-5 py-4 font-medium text-muted">Findings</th>
                        <th className="px-5 py-4 font-medium text-muted">Status</th>
                        <th className="px-5 py-4 text-right font-medium text-muted">Report</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredScans.map((scan) => {
                        const status = getScanStatus(scan.status);
                        const StatusIcon = status.icon;
                        return (
                          <tr key={scan.id} className="transition-colors hover:bg-surface-secondary/50">
                            <td className="px-5 py-4">
                              <div className="max-w-[240px]">
                                <p className="truncate font-medium text-foreground">{scan.filename}</p>
                                <p className="mt-1 text-xs text-muted">
                                  {scan.source_type === "GITHUB" ? "GitHub Repository" : "File Upload"}
                                </p>
                                {scan.repository_url && (
                                  <a href={scan.repository_url} target="_blank" rel="noreferrer" className="mt-1 block truncate text-xs text-primary hover:underline">
                                    {scan.repository_url}
                                  </a>
                                )}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-xs text-muted">{formatDateTime(scan.created_at)}</td>
                            <td className="px-5 py-4 font-medium text-foreground">{scan.total_dependencies}</td>
                            <td className="px-5 py-4 text-xs text-muted">
                              {scan.scanned_dependencies} / {scan.skipped_dependencies} / {scan.failed_dependencies}
                            </td>
                            <td className="px-5 py-4 text-foreground">{getTotalFindings(scan.vulnerability_summary)}</td>
                            <td className="px-5 py-4">
                              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}>
                                <StatusIcon size={13} />
                                {status.label}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <Link href={`/dashboard/history/${scan.id}`} className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-primary hover:text-primary-hover">
                                View report <ChevronRight size={14} />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {filteredScans.length === 0 && (
                  <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
                    <Search size={24} className="mx-auto text-muted" />
                    <p className="mt-3 text-sm font-medium text-foreground">No scans match these filters</p>
                    <p className="mt-1 text-xs text-muted">Try changing the search term, status, or source.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setHistorySearch("");
                        setHistoryStatusFilter("ALL");
                        setHistorySourceFilter("ALL");
                      }}
                      className="mt-3 text-xs font-semibold text-primary hover:underline"
                    >
                      Clear filters
                    </button>
                  </div>
                )}
                <p className="text-xs text-muted">
                  Showing {filteredScans.length} of {scans.length} scans. Open a report to access its detailed results and PDF/CSV exports.
                </p>
              </>
            )}
          </div>
        )}

        {/* ============================== */}
        {/* Dependencies Tab */}
        {/* ============================== */}

        {activeTab === "DEPENDENCIES" && (
          <div className="space-y-5 pt-6">
            <div>
              <h2 className="font-semibold text-foreground">
                Dependency Inventory
              </h2>

              <p className="mt-1 text-xs text-muted">
                Dependencies from the latest completed scan.
              </p>
            </div>

            {!latestScan ? (
              <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
                <Package size={32} className="mx-auto text-muted" />

                <h3 className="mt-4 font-semibold text-foreground">
                  No dependencies available
                </h3>

                <p className="mt-2 text-sm text-muted">
                  Run a project scan to populate its dependency inventory.
                </p>
              </div>
            ) : !latestScanCompleted ? (
              <div className="rounded-xl border border-warning/30 bg-surface p-5">
                <p className="text-sm text-muted">
                  The latest scan did not complete successfully. Its dependency
                  inventory is not displayed as current data.
                </p>
              </div>
            ) : !data.latestScanDetail ? (
              <div className="rounded-xl border border-warning/30 bg-surface p-5">
                <p className="text-sm text-muted">
                  The latest completed scan summary is available, but its
                  dependency details could not be loaded. Please refresh.
                </p>

                <button
                  type="button"
                  onClick={loadProjectData}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-hover"
                >
                  <RefreshCw size={14} />
                  Refresh
                </button>
              </div>
            ) : dependencies.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
                <Package size={32} className="mx-auto text-muted" />

                <h3 className="mt-4 font-semibold text-foreground">
                  No dependencies found
                </h3>

                <p className="mt-2 text-sm text-muted">
                  The latest completed scan contains no dependency records.
                </p>
              </div>
            ) : (
              <>
                {/* Dependency Summary */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border bg-surface p-4">
                    <p className="text-xs text-muted">Total Dependencies</p>
                    <p className="mt-2 text-2xl font-semibold text-foreground">
                      {dependencies.length}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-4">
                    <p className="text-xs text-muted">Vulnerable</p>
                    <p className="mt-2 text-2xl font-semibold text-danger">
                      {dependencies.filter((item) => item.vulnerable).length}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-4">
                    <p className="text-xs text-muted">Outdated</p>
                    <p className="mt-2 text-2xl font-semibold text-warning">
                      {outdatedCount}
                    </p>
                  </div>
                </div>

                {/* Search and Filter */}
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      size={17}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                    />

                    <input
                      type="search"
                      value={dependencySearch}
                      onChange={(event) =>
                        setDependencySearch(event.target.value)
                      }
                      placeholder="Search dependencies..."
                      aria-label="Search dependencies"
                      className="w-full rounded-lg border border-border bg-surface py-2.5 pl-10 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10"
                    />
                  </div>

                  <select value={ecosystemFilter} onChange={(event) => setEcosystemFilter(event.target.value)} aria-label="Filter by ecosystem" className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10">
                    <option value="ALL">All ecosystems</option><option value="NPM">npm</option><option value="PYPI">PyPI</option>
                  </select>
                  <select value={severityFilter} onChange={(event) => setSeverityFilter(event.target.value)} aria-label="Filter by severity" className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10">
                    <option value="ALL">All severities</option><option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option>
                  </select>
                  <select value={vulnerabilityFilter} onChange={(event) => setVulnerabilityFilter(event.target.value)} aria-label="Filter by vulnerability status" className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10">
                    <option value="ALL">Any vulnerability status</option><option value="VULNERABLE">Vulnerable</option><option value="SAFE">Non-vulnerable</option>
                  </select>
                  <select value={updateFilter} onChange={(event) => setUpdateFilter(event.target.value)} aria-label="Filter by update status" className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10">
                    <option value="ALL">Any update status</option><option value="OUTDATED">Outdated</option><option value="UP_TO_DATE">Up to date</option>
                  </select>
                  <select value={scanStatusFilter} onChange={(event) => setScanStatusFilter(event.target.value)} aria-label="Filter by scan status" className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10">
                    <option value="ALL">Any scan status</option><option value="COMPLETED">Scanned</option><option value="SKIPPED">Skipped</option><option value="FAILED">Failed</option>
                  </select>
                </div>

                {/* Dependency Table */}
                {filteredDependencies.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
                    <Search size={28} className="mx-auto text-muted" />

                    <h3 className="mt-3 font-semibold text-foreground">
                      No matching dependencies
                    </h3>

                    <p className="mt-1 text-sm text-muted">
                      Try changing your search or filter.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setDependencySearch("");
                        setEcosystemFilter("ALL");
                        setSeverityFilter("ALL");
                        setVulnerabilityFilter("ALL");
                        setUpdateFilter("ALL");
                        setScanStatusFilter("ALL");
                      }}
                      className="mt-3 text-sm font-medium text-primary hover:text-primary-hover"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border bg-surface">
                    <table className="w-full min-w-[1000px] text-left text-sm">
                      <thead className="border-b border-border bg-surface-secondary">
                        <tr>
                          <th className="px-4 py-4 font-medium text-muted">
                            Package
                          </th>
                          <th className="px-4 py-4 font-medium text-muted">
                            Ecosystem
                          </th>
                          <th className="px-4 py-4 font-medium text-muted">
                            Version
                          </th>
                          <th className="px-4 py-4 font-medium text-muted">
                            License
                          </th>
                          <th className="px-4 py-4 font-medium text-muted">
                            Vulnerabilities
                          </th>
                          <th className="px-4 py-4 font-medium text-muted">
                            Update Status
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-border">
                        {filteredDependencies.map((dependency: SavedScanDependency) => {
                          const expanded = expandedDependencies.has(dependency.id);

                          return (
                            <Fragment key={dependency.id}>
                              <tr
                                key={dependency.id}
                                className="transition-colors hover:bg-surface-secondary/50"
                              >
                                <td className="px-4 py-4">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedDependencies((current) => {
                                        const next = new Set(current);
                                        if (next.has(dependency.id)) next.delete(dependency.id);
                                        else next.add(dependency.id);
                                        return next;
                                      })
                                    }
                                    aria-expanded={expanded}
                                    className="inline-flex items-center gap-2 text-left font-medium text-foreground hover:text-primary"
                                  >
                                    {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                    {dependency.package_name}
                                  </button>
                                  <p className="mt-1 pl-6 text-[11px] text-muted">
                                    {dependency.dependency_type ?? "Dependency"}
                                  </p>
                                </td>
                                <td className="px-4 py-4 text-xs text-muted">{dependency.ecosystem}</td>
                                <td className="px-4 py-4 font-mono text-xs text-foreground">{dependency.declared_version}</td>
                                <td className="px-4 py-4">
                                  <span className="text-xs text-foreground">{getLicenseLabel(dependency.license)}</span>
                                  <p className="mt-1 text-[10px] text-muted">
                                    {dependency.license_category ?? "Category unknown"} · {dependency.license_status}
                                  </p>
                                </td>
                                <td className="px-4 py-4">
                                  {dependency.vulnerable ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger">
                                      <ShieldAlert size={12} />{dependency.total_vulnerabilities}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600">
                                      <ShieldCheck size={12} />0
                                    </span>
                                  )}
                                  <p className="mt-1 text-[10px] text-muted">Scan: {dependency.scan_status}</p>
                                </td>
                                <td className="px-4 py-4">
                                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${getOutdatedClass(dependency.outdated_status)}`}>
                                    {getOutdatedLabel(dependency.outdated_status)}
                                  </span>
                                  {dependency.latest_version && (
                                    <p className="mt-1 text-[10px] text-muted">Latest: {dependency.latest_version}</p>
                                  )}
                                </td>
                              </tr>
                              {expanded && (
                                <tr key={`${dependency.id}-details`} className="bg-surface-secondary/30">
                                  <td colSpan={6} className="px-5 py-5">
                                    <div className="grid gap-4 lg:grid-cols-2">
                                      <div className="rounded-lg border border-border bg-surface p-4">
                                        <h4 className="text-sm font-semibold text-foreground">Check Status</h4>
                                        <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                                          <p>Vulnerability: <strong>{dependency.scan_status}</strong></p>
                                          <p>License: <strong>{dependency.license_status}</strong></p>
                                          <p>Version: <strong>{dependency.outdated_status}</strong></p>
                                        </div>
                                        <p className="mt-3 text-xs text-muted">License: {getLicenseLabel(dependency.license)} · Category: {dependency.license_category ?? "Unknown"}</p>
                                        <p className="mt-1 text-xs text-muted">Declared: {dependency.declared_version} · Latest: {dependency.latest_version ?? "Not available"}</p>
                                      </div>
                                      <div className="rounded-lg border border-border bg-surface p-4">
                                        <h4 className="text-sm font-semibold text-foreground">Vulnerability Findings ({dependency.findings.length})</h4>
                                        {dependency.findings.length === 0 ? (
                                          <p className="mt-3 text-xs text-muted">No vulnerability findings were saved for this dependency.</p>
                                        ) : (
                                          <div className="mt-3 space-y-3">
                                            {dependency.findings.map((finding, index) => (
                                              <div key={`${finding.vulnerability_id}-${index}`} className="rounded-lg border border-border p-3">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                  <p className="font-mono text-xs font-semibold text-foreground">{finding.vulnerability_id}</p>
                                                  <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${finding.severity.toUpperCase() === "CRITICAL" || finding.severity.toUpperCase() === "HIGH" ? "bg-danger/10 text-danger" : finding.severity.toUpperCase() === "MEDIUM" ? "bg-warning/10 text-warning" : "bg-surface-secondary text-muted"}`}>{finding.severity || "UNKNOWN"}</span>
                                                </div>
                                                <p className="mt-2 text-xs leading-5 text-muted">{finding.summary ?? "No summary available."}</p>
                                                <div className="mt-3">
                                                  <RemediationGuidance
                                                    vulnerabilityId={finding.vulnerability_id}
                                                    packageName={dependency.package_name}
                                                    ecosystem={dependency.ecosystem}
                                                    currentVersion={dependency.declared_version}
                                                    affectedVersions={finding.affected_versions}
                                                  />
                                                </div>
                                                {(finding.aliases ?? []).length > 0 && (
                                                  <p className="mt-2 text-[11px] text-muted">Aliases: {finding.aliases?.join(", ")}</p>
                                                )}
                                                {(finding.affected_versions ?? []).length > 0 && (
                                                  <div className="mt-2 text-[11px] text-muted">
                                                    <p className="font-semibold text-foreground">Affected version ranges</p>
                                                    {finding.affected_versions?.map((version, versionIndex) => (
                                                      <p key={versionIndex}>Introduced: {version.introduced_version ?? "Unknown"} · Fixed: {version.fixed_version ?? "Not specified"}</p>
                                                    ))}
                                                  </div>
                                                )}
                                                {(finding.references ?? []).length > 0 && (
                                                  <div className="mt-2 flex flex-wrap gap-3">
                                                    {finding.references?.map((reference, referenceIndex) => (
                                                      <a key={referenceIndex} href={reference.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                                                        {reference.type ?? "Advisory reference"}<ExternalLink size={10} />
                                                      </a>
                                                    ))}
                                                  </div>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="text-xs text-muted">
                  Showing {filteredDependencies.length} of {dependencies.length}{" "}
                  dependencies.
                </p>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

// ==============================
// Page Component
// ==============================

export default function ProjectDetailsPage({
  params,
}: ProjectDetailsPageProps) {
  return (
    <Suspense fallback={<ProjectDetailsFallback />}>
      <ProjectDetailsContent params={params} />
    </Suspense>
  );
}
