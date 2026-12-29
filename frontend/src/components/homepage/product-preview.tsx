
import {
  ShieldCheck,
  LayoutDashboard,
  ScanSearch,
  History,
  FolderKanban,
  Settings,
  ArrowUpRight,
  Sun,
  Activity,
  Package,
  ShieldAlert,
  AlertTriangle,
  Scale,
  RefreshCw,
  CheckCircle2,
  Clock3,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Reveal } from "@/components/ui/reveal";

const navigation = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "New Scan", icon: ScanSearch, active: false },
  { label: "Projects", icon: FolderKanban, active: false },
  { label: "Scan History", icon: History, active: false },
  { label: "Settings", icon: Settings, active: false },
];

const statistics = [
  {
    title: "Total Scans",
    value: "19",
    description: "Recorded dependency scans",
    icon: Activity,
    color: "text-primary",
    background: "bg-primary/10",
  },
  {
    title: "Dependencies",
    value: "997",
    description: "Dependencies across all scans",
    icon: Package,
    color: "text-primary",
    background: "bg-primary/10",
  },
  {
    title: "Vulnerabilities",
    value: "128",
    description: "Findings across all scans",
    icon: ShieldAlert,
    color: "text-danger",
    background: "bg-danger/10",
  },
  {
    title: "High Severity",
    value: "30",
    description: "High-severity findings",
    icon: AlertTriangle,
    color: "text-warning",
    background: "bg-warning/10",
  },
];

const severityData = [
  { label: "Critical", value: 0, color: "#dc2626" },
  { label: "High", value: 30, color: "#ea580c" },
  { label: "Medium", value: 47, color: "#d97706" },
  { label: "Low", value: 14, color: "#2563eb" },
  { label: "Unknown", value: 37, color: "#64748b" },
];

const licenseData = [
  { label: "Permissive", value: "64", color: "bg-emerald-500" },
  { label: "Copyleft", value: "12", color: "bg-red-500" },
  { label: "Weak Copyleft", value: "8", color: "bg-amber-500" },
  { label: "Unknown", value: "5", color: "bg-slate-500" },
];

const recentScans = [
  {
    file: "package-lock.json",
    status: "COMPLETED",
    dependencies: "86",
    findings: "12",
    date: "12/20/2026",
  },
  {
    file: "requirements.txt",
    status: "COMPLETED",
    dependencies: "42",
    findings: "5",
    date: "12/19/2026",
  },
  {
    file: "poetry.lock",
    status: "COMPLETED",
    dependencies: "64",
    findings: "8",
    date: "12/18/2026",
  },
];

export function ProductPreview() {
  return (
    <section
      className="border-y border-border bg-surface-secondary/40 py-24 sm:py-32"
    >
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="INSIDE DEPGUARD"
            title="A workspace built for dependency visibility."
            description="Monitor dependency security, review vulnerability findings and understand your project's open-source dependency health in one workspace."
          />
        </Reveal>

        <Reveal delay={0.15}>
          <div className="mt-14 overflow-hidden rounded-xl border border-border bg-background shadow-[0_16px_60px_rgba(23,28,36,0.12)] transition-shadow duration-300 hover:shadow-[0_20px_70px_rgba(23,28,36,0.16)]">

            {/* Dashboard application layout */}
            <div className="flex min-w-0">

              {/* Sidebar */}
              <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-surface sm:flex lg:w-64">

                {/* Brand */}
                <div className="flex h-[72px] shrink-0 items-center gap-3 border-b border-border px-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
                    <ShieldCheck size={21} />
                  </span>

                  <span className="text-lg font-semibold tracking-tight text-foreground">
                    DepGuard<span className="text-primary">.</span>
                  </span>
                </div>

                {/* Navigation */}
                <div className="flex-1 px-4 py-7">
                  <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Workspace
                  </p>

                  <nav className="space-y-1">
                    {navigation.map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.label}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${
                            item.active
                              ? "bg-surface-secondary text-primary"
                              : "text-muted hover:bg-surface-secondary hover:text-foreground"
                          }`}
                        >
                          <Icon size={18} strokeWidth={1.8} />
                          {item.label}
                        </div>
                      );
                    })}
                  </nav>
                </div>

                {/* Sidebar footer */}
                <div className="border-t border-border p-4">
                  <div className="flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium text-muted">
                    Back to homepage
                    <ArrowUpRight size={16} />
                  </div>
                </div>
              </aside>

              {/* Main dashboard */}
              <div className="min-w-0 flex-1">

                {/* Topbar */}
                <header className="flex h-[72px] items-center justify-between border-b border-border bg-background/95 px-4 sm:px-6 lg:px-8">
                  <div>
                    <p className="text-xs text-muted">Workspace</p>
                    <h3 className="mt-1 text-base font-semibold tracking-tight text-foreground">
                      Overview
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="hidden text-xs font-medium text-muted sm:block">
                      DepGuard Workspace
                    </span>

                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground">
                      <Sun size={18} />
                    </div>
                  </div>
                </header>

                {/* Dashboard content */}
                <main className="min-w-0 p-4 sm:p-6 lg:p-8">

                  {/* Page heading */}
                  <div className="mb-7">
                    <p className="text-xs text-muted">
                      Welcome to DepGuard
                    </p>

                    <h2 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl lg:text-3xl">
                      Dependency Security Overview
                    </h2>

                    <p className="mt-2 max-w-2xl text-xs leading-6 text-muted sm:text-sm">
                      Monitor your project dependencies, review security findings,
                      analyze open-source licenses and identify outdated packages.
                    </p>
                  </div>

                  {/* Summary cards */}
                  <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    {statistics.map((stat) => {
                      const Icon = stat.icon;

                      return (
                        <div
                          key={stat.title}
                          className="group rounded-xl border border-border bg-surface p-3 transition-all duration-300 hover:border-primary/30 hover:shadow-md sm:p-4 lg:p-5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-medium text-muted sm:text-sm">
                              {stat.title}
                            </p>

                            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${stat.background} ${stat.color} transition-transform duration-300 group-hover:scale-110 sm:h-10 sm:w-10`}>
                              <Icon size={18} />
                            </div>
                          </div>

                          <p className={`mt-3 text-2xl font-semibold tracking-tight tabular-nums sm:mt-4 sm:text-3xl ${stat.color}`}>
                            {stat.value}
                          </p>

                          <p className="mt-1 text-[10px] leading-5 text-muted sm:text-xs">
                            {stat.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Severity chart */}
                  <section className="mt-6 rounded-xl border border-border bg-surface p-4 transition-shadow duration-300 hover:shadow-sm sm:mt-8 sm:p-6">
                    <h3 className="text-sm font-semibold text-foreground sm:text-base">
                      Vulnerability Severity Breakdown
                    </h3>

                    <p className="mt-1 text-xs text-muted sm:text-sm">
                      Distribution of detected vulnerability findings.
                    </p>

                    <div className="mt-6 flex h-40 items-end justify-between gap-3 border-b border-border px-2 sm:h-52 sm:px-5">
                      {severityData.map((item) => (
                        <div
                          key={item.label}
                          className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                        >
                          <span className="text-[10px] font-medium text-muted opacity-0 transition-opacity group-hover:opacity-100 sm:text-xs">
                            {item.value}
                          </span>

                          <div className="flex h-full w-full items-end justify-center">
                            <div
                              className="w-1/2 max-w-12 rounded-t-md transition-all duration-300 group-hover:brightness-110"
                              style={{
                                height: `${Math.max((item.value / 60) * 100, 0)}%`,
                                backgroundColor: item.color,
                                minHeight: item.value > 0 ? "4px" : "0px",
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="mt-2 flex justify-between gap-1">
                      {severityData.map((item) => (
                        <span
                          key={item.label}
                          className="flex-1 text-center text-[9px] text-muted sm:text-xs"
                        >
                          {item.label}
                        </span>
                      ))}
                    </div>
                  </section>

                  {/* License overview */}
                  <section className="mt-6 rounded-xl border border-border bg-surface p-4 sm:mt-8 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Scale size={19} />
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          License Overview
                        </h3>
                        <p className="mt-1 text-[10px] text-muted sm:text-xs">
                          License classifications across saved dependency scans.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {licenseData.map((item) => (
                        <div
                          key={item.label}
                          className="rounded-lg border border-border p-3 transition-colors duration-200 hover:bg-surface-secondary/50 sm:p-4"
                        >
                          <div className="flex items-center gap-2">
                            <span className={`h-2 w-2 rounded-full ${item.color}`} />
                            <span className="text-[10px] text-muted sm:text-xs">
                              {item.label}
                            </span>
                          </div>

                          <p className="mt-3 text-xl font-semibold text-foreground tabular-nums">
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Outdated overview */}
                  <section className="mt-6 rounded-xl border border-border bg-surface p-4 sm:mt-8 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <RefreshCw size={19} />
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          Outdated Dependency Overview
                        </h3>
                        <p className="mt-1 text-[10px] text-muted sm:text-xs">
                          Version comparison across saved dependency scans.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { label: "Outdated", value: "18", color: "text-orange-600" },
                        { label: "Up to date", value: "72", color: "text-emerald-600" },
                        { label: "Skipped", value: "9", color: "text-amber-600" },
                        { label: "Failed", value: "2", color: "text-red-600" },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-lg border border-border p-3 transition-colors duration-200 hover:bg-surface-secondary/50 sm:p-4"
                        >
                          <p className="text-[10px] text-muted sm:text-xs">
                            {item.label}
                          </p>
                          <p className={`mt-2 text-xl font-semibold tabular-nums ${item.color}`}>
                            {item.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Recent scans */}
                  <section className="mt-6 overflow-hidden rounded-xl border border-border bg-surface sm:mt-8">
                    <div className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-6">
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          Recent Scans
                        </h3>
                        <p className="mt-1 text-[10px] text-muted sm:text-xs">
                          Your latest dependency security scans.
                        </p>
                      </div>

                      <span className="flex items-center gap-1 text-xs font-medium text-primary">
                        View all
                        <ArrowUpRight size={14} />
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[480px] text-left text-xs">
                        <thead className="bg-background text-muted">
                          <tr>
                            <th className="px-4 py-3 font-medium sm:px-6">File</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 font-medium">Dependencies</th>
                            <th className="px-4 py-3 font-medium">Findings</th>
                            <th className="px-4 py-3 font-medium">Date</th>
                          </tr>
                        </thead>

                        <tbody>
                          {recentScans.map((scan) => (
                            <tr
                              key={scan.file}
                              className="border-t border-border transition-colors duration-200 hover:bg-surface-secondary/40"
                            >
                              <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground sm:px-6">
                                {scan.file}
                              </td>

                              <td className="whitespace-nowrap px-4 py-3">
                                <span className="rounded-full bg-success/10 px-2 py-1 text-[10px] font-medium text-success">
                                  <CheckCircle2 size={10} className="mr-1 inline" />
                                  {scan.status}
                                </span>
                              </td>

                              <td className="px-4 py-3 text-foreground">
                                {scan.dependencies}
                              </td>

                              <td className="px-4 py-3 text-foreground">
                                {scan.findings}
                              </td>

                              <td className="whitespace-nowrap px-4 py-3 text-muted">
                                {scan.date}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <div className="mt-5 flex items-center gap-2 text-[10px] text-muted sm:text-xs">
                    <Clock3 size={13} />
                    Illustrative dashboard data. This is not a live scan.
                  </div>
                </main>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
