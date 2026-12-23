"use client";

import { useEffect, useState } from "react";

import {
  Activity,
  Package,
  ShieldAlert,
  AlertTriangle,
  Scale,
  ShieldCheck,
  HelpCircle,
  FileWarning,
  RefreshCw,
  Clock,
  CheckCircle2,
} from "lucide-react";

import {
  getScanHistory,
  getScanHistoryDetail,
  type ScanHistoryItem,
  type ScanHistoryDetail,
} from "@/lib/api";

import { StatCard } from "@/components/dashboard/stat-card";
import { SeverityChart } from "@/components/dashboard/severity-chart";
import { RecentScans } from "@/components/dashboard/recent-scans";

interface LicenseStatistics {
  checked: number;
  permissive: number;
  copyleft: number;
  weakCopyleft: number;
  proprietary: number;
  unknown: number;
  skipped: number;
  failed: number;
}

interface OutdatedStatistics {
  outdated: number;
  upToDate: number;
  skipped: number;
  failed: number;
  unknown: number;
}

export default function DashboardPage() {
  const [scans, setScans] = useState<ScanHistoryItem[]>([]);

  const [licenseStats, setLicenseStats] = useState<LicenseStatistics>({
    checked: 0,
    permissive: 0,
    copyleft: 0,
    weakCopyleft: 0,
    proprietary: 0,
    unknown: 0,
    skipped: 0,
    failed: 0,
  });

  const [outdatedStats, setOutdatedStats] = useState<OutdatedStatistics>({
    outdated: 0,
    upToDate: 0,
    skipped: 0,
    failed: 0,
    unknown: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError(null);

        const data = await getScanHistory();

        // Retrieve dependency details for license and version statistics.
        const details: ScanHistoryDetail[] = await Promise.all(
          data.map((scan) => getScanHistoryDetail(scan.id)),
        );

        const licenseTotals: LicenseStatistics = {
          checked: 0,
          permissive: 0,
          copyleft: 0,
          weakCopyleft: 0,
          proprietary: 0,
          unknown: 0,
          skipped: 0,
          failed: 0,
        };

        const outdatedTotals: OutdatedStatistics = {
          outdated: 0,
          upToDate: 0,
          skipped: 0,
          failed: 0,
          unknown: 0,
        };

        details.forEach((scan) => {
          scan.dependencies.forEach((dependency) => {
            // License statistics
            switch (dependency.license_status) {
              case "COMPLETED":
                licenseTotals.checked++;

                switch (dependency.license_category) {
                  case "PERMISSIVE":
                    licenseTotals.permissive++;
                    break;
                  case "COPYLEFT":
                    licenseTotals.copyleft++;
                    break;
                  case "WEAK_COPYLEFT":
                    licenseTotals.weakCopyleft++;
                    break;
                  case "PROPRIETARY":
                    licenseTotals.proprietary++;
                    break;
                  default:
                    licenseTotals.unknown++;
                    break;
                }
                break;

              case "SKIPPED":
                licenseTotals.skipped++;
                break;

              case "FAILED":
                licenseTotals.failed++;
                break;

              default:
                licenseTotals.unknown++;
                break;
            }

            // Outdated dependency statistics
            switch (dependency.outdated_status) {
              case "OUTDATED":
                outdatedTotals.outdated++;
                break;
              case "UP_TO_DATE":
                outdatedTotals.upToDate++;
                break;
              case "SKIPPED":
                outdatedTotals.skipped++;
                break;
              case "FAILED":
                outdatedTotals.failed++;
                break;
              default:
                outdatedTotals.unknown++;
                break;
            }
          });
        });

        if (active) {
          setScans(data);
          setLicenseStats(licenseTotals);
          setOutdatedStats(outdatedTotals);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load dashboard data.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  // Vulnerability statistics
  const statistics = scans.reduce(
    (totals, scan) => {
      const summary = scan.vulnerability_summary;

      totals.dependencies += scan.total_dependencies;
      totals.vulnerabilities += summary?.total ?? 0;
      totals.high += summary?.high ?? 0;
      totals.critical += summary?.critical ?? 0;
      totals.medium += summary?.medium ?? 0;
      totals.low += summary?.low ?? 0;
      totals.unknown += summary?.unknown ?? 0;

      return totals;
    },
    {
      dependencies: 0,
      vulnerabilities: 0,
      high: 0,
      critical: 0,
      medium: 0,
      low: 0,
      unknown: 0,
    },
  );

  const cards = [
    {
      title: "Total Scans",
      value: scans.length,
      description: "Recorded dependency scans",
      icon: Activity,
      iconColor: "text-primary",
    },
    {
      title: "Dependencies",
      value: statistics.dependencies,
      description: "Dependencies across all scans",
      icon: Package,
      iconColor: "text-primary",
    },
    {
      title: "Vulnerabilities",
      value: statistics.vulnerabilities,
      description: "Findings across all scans",
      icon: ShieldAlert,
      iconColor: "text-danger",
    },
    {
      title: "High Severity",
      value: statistics.high,
      description: "High-severity findings",
      icon: AlertTriangle,
      iconColor: "text-warning",
    },
  ];

  const licenseCategories = [
    {
      label: "Permissive",
      value: licenseStats.permissive,
      color: "bg-emerald-500",
      textColor: "text-emerald-600",
    },
    {
      label: "Copyleft",
      value: licenseStats.copyleft,
      color: "bg-red-500",
      textColor: "text-red-600",
    },
    {
      label: "Weak Copyleft",
      value: licenseStats.weakCopyleft,
      color: "bg-amber-500",
      textColor: "text-amber-600",
    },
    {
      label: "Proprietary",
      value: licenseStats.proprietary,
      color: "bg-purple-500",
      textColor: "text-purple-600",
    },
    {
      label: "Unknown",
      value: licenseStats.unknown,
      color: "bg-slate-500",
      textColor: "text-slate-500",
    },
  ];

  const totalCategorized =
    licenseStats.permissive +
    licenseStats.copyleft +
    licenseStats.weakCopyleft +
    licenseStats.proprietary +
    licenseStats.unknown;

  return (
    <div>
      {/* Dashboard Header */}
      <div className="mb-8">
        <p className="text-sm text-muted">Welcome to DepGuard</p>

        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Dependency Security Overview
        </h2>

        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          Monitor your project dependencies, review security findings, analyze
          open-source licenses and identify outdated packages.
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div
          role="status"
          className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-muted"
        >
          Loading dashboard statistics...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-surface p-6"
        >
          <h3 className="font-semibold text-danger">
            Unable to load dashboard
          </h3>
          <p className="mt-2 text-sm text-muted">{error}</p>
        </div>
      )}

      {/* Dashboard Content */}
      {!loading && !error && (
        <>
          {/* Main Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
              const valueColor =
                card.title === "Vulnerabilities"
                  ? "text-danger"
                  : card.title === "High Severity"
                    ? "text-warning"
                    : "text-primary";

              return (
                <div
                  key={card.title}
                  className="rounded-xl border border-border bg-surface p-5 transition-shadow hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-muted">
                      {card.title}
                    </p>
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg bg-surface-secondary ${card.iconColor}`}
                    >
                      <card.icon size={20} />
                    </div>
                  </div>

                  <p
                    className={`mt-4 text-3xl font-semibold tracking-tight ${valueColor}`}
                  >
                    {card.value}
                  </p>

                  <p className="mt-1 text-xs text-muted">{card.description}</p>
                </div>
              );
            })}
          </div>

          {/* Vulnerability Severity Chart */}
          <div className="mt-8">
            <SeverityChart
              summary={{
                critical: statistics.critical,
                high: statistics.high,
                medium: statistics.medium,
                low: statistics.low,
                unknown: statistics.unknown,
              }}
            />
          </div>

          {/* License Overview */}
          <section className="mt-8 rounded-xl border border-border bg-surface p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Scale size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">
                  License Overview
                </h3>
                <p className="mt-1 text-xs text-muted">
                  License classifications across saved dependency scans.
                </p>
              </div>
            </div>

            {/* License Summary Cards */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              <div className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted">License Checked</p>
                  <ShieldCheck size={18} className="text-emerald-600" />
                </div>
                <p className="mt-3 text-2xl font-semibold text-primary">
                  {licenseStats.checked}
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted">Permissive</p>
                  <ShieldCheck size={18} className="text-emerald-600" />
                </div>
                <p className="mt-3 text-2xl font-semibold text-emerald-600">
                  {licenseStats.permissive}
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted">Copyleft</p>
                  <Scale size={18} className="text-red-600" />
                </div>
                <p className="mt-3 text-2xl font-semibold text-red-600">
                  {licenseStats.copyleft}
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted">Unknown</p>
                  <HelpCircle size={18} className="text-slate-500" />
                </div>
                <p className="mt-3 text-2xl font-semibold text-slate-500">
                  {licenseStats.unknown}
                </p>
              </div>
            </div>

            {/* License Distribution */}
            <div className="mt-7">
              <h4 className="mb-4 text-sm font-semibold text-foreground">
                License Distribution
              </h4>

              {totalCategorized === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-8 text-center">
                  <FileWarning size={24} className="mx-auto text-muted" />
                  <p className="mt-3 text-sm text-muted">
                    No completed license classifications available yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {licenseCategories.map((category) => {
                    const percentage =
                      (category.value / totalCategorized) * 100;

                    return (
                      <div key={category.label}>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-sm text-muted">
                            {category.label}
                          </span>
                          <span
                            className={`text-sm font-semibold tabular-nums ${category.textColor}`}
                          >
                            {category.value}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-secondary">
                          <div
                            className={`h-full rounded-full transition-all ${category.color}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* License Scan Status */}
            <div className="mt-7 grid grid-cols-2 gap-3 border-t border-border pt-5 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted">Completed</p>
                <p className="mt-1 text-lg font-semibold text-emerald-600">
                  {licenseStats.checked}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Skipped</p>
                <p className="mt-1 text-lg font-semibold text-muted">
                  {licenseStats.skipped}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Failed</p>
                <p className="mt-1 text-lg font-semibold text-red-600">
                  {licenseStats.failed}
                </p>
              </div>
            </div>

            <p className="mt-5 text-xs leading-5 text-muted">
              License classifications are automated indicators based on
              retrieved metadata. They do not establish legal compliance.
              Unknown and ambiguous licenses require manual review.
            </p>
          </section>

          {/* Outdated Dependency Overview */}
          <section className="mt-8 rounded-xl border border-border bg-surface p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <RefreshCw size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">
                  Outdated Dependency Overview
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Version comparison across saved dependency scans.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs text-muted">Outdated</p>
                <p className="mt-3 text-2xl font-semibold text-orange-600">
                  {outdatedStats.outdated}
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <p className="text-xs text-muted">Up to date</p>
                <p className="mt-3 text-2xl font-semibold text-emerald-600">
                  {outdatedStats.upToDate}
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <p className="text-xs text-muted">Skipped</p>
                <p className="mt-3 text-2xl font-semibold text-amber-600">
                  {outdatedStats.skipped}
                </p>
              </div>

              <div className="rounded-lg border border-border p-4">
                <p className="text-xs text-muted">Failed</p>
                <p className="mt-3 text-2xl font-semibold text-red-600">
                  {outdatedStats.failed}
                </p>
              </div>
            </div>

            {outdatedStats.unknown > 0 && (
              <div className="mt-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-surface-secondary px-3 py-1.5 text-xs font-medium text-muted">
                  Unknown results
                  <span className="font-semibold tabular-nums">
                    {outdatedStats.unknown}
                  </span>
                </span>
              </div>
            )}

            <p className="mt-5 text-xs leading-5 text-muted">
              Version comparisons use declared manifest versions and the latest
              registry versions. They do not confirm installed versions. Review
              compatibility before upgrading dependencies.
            </p>
          </section>

          {/* Recent Scans */}
          <div className="mt-8">
            <RecentScans scans={scans} />
          </div>
        </>
      )}
    </div>
  );
}
