
import {
  ShieldCheck,
  LayoutDashboard,
  ScanSearch,
  History,
  Settings,
  Search,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ChevronDown,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/ui/reveal";

const dependencies = [
  {
    name: "lodash",
    version: "4.17.19",
    type: "Production",
    status: "Vulnerable",
    severity: "High",
  },
  {
    name: "express",
    version: "4.18.2",
    type: "Production",
    status: "Vulnerable",
    severity: "Medium",
  },
  {
    name: "axios",
    version: "^1.6.0",
    type: "Production",
    status: "Skipped",
    severity: "Unknown",
  },
  {
    name: "typescript",
    version: "^5.3.0",
    type: "Development",
    status: "Not analyzed",
    severity: "Unknown",
  },
];

const navigation = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "New Scan", icon: ScanSearch, active: false },
  { label: "Scan History", icon: History, active: false },
  { label: "Settings", icon: Settings, active: false },
];

export function ProductPreview() {
  return (
    <section className="border-y border-border bg-surface-secondary/40 py-24 sm:py-32">
      <Container>
        <Reveal>
  <SectionHeading
    eyebrow="INSIDE DEPGUARD"
    title="A workspace built for dependency visibility."
    description="Explore how dependency information, scan statuses and security findings come together in a structured developer workspace."
  />
</Reveal>

        {/* Application window */}
        <Reveal delay={0.15}>
        <div className="mt-14 overflow-hidden rounded-xl border border-border bg-surface shadow-[0_12px_50px_rgba(23,28,36,0.07)]">

          {/* Application top bar */}
          <div className="flex h-14 items-center justify-between border-b border-border px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                <ShieldCheck size={17} />
              </span>
              <span className="text-sm font-semibold text-foreground">
                DepGuard
              </span>
            </div>

            <Badge variant="info">Interface preview</Badge>
          </div>

          <div className="flex min-w-0">

            {/* Sidebar */}
            <aside className="hidden w-52 shrink-0 border-r border-border bg-background p-4 md:block">
              <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted">
                Workspace
              </p>

              <div className="space-y-1">
                {navigation.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-xs font-medium ${
                        item.active
                          ? "bg-surface-secondary text-foreground"
                          : "text-muted"
                      }`}
                    >
                      <Icon size={16} />
                      {item.label}
                    </div>
                  );
                })}
              </div>

              <div className="mt-10 border-t border-border pt-5">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  Project
                </p>

                <div className="mt-3 flex items-center gap-2 px-3">
                  <span className="h-2 w-2 rounded-full bg-success" />
                  <span className="text-xs text-foreground">
                    Demo project
                  </span>
                </div>
              </div>
            </aside>

            {/* Main application area */}
            <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">

              {/* Project heading */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-muted">
                    Workspace / Demo project
                  </p>

                  <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground">
                    Scan overview
                  </h3>

                  <p className="mt-1 text-xs text-muted">
                    package.json · Example scan
                  </p>
                </div>

                <Badge variant="success">
                  <CheckCircle2 size={12} className="mr-1" />
                  Completed
                </Badge>
              </div>

              {/* Summary cards */}
              <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  {
                    label: "Dependencies",
                    value: "32",
                    icon: LayoutDashboard,
                  },
                  {
                    label: "Scanned",
                    value: "28",
                    icon: CheckCircle2,
                  },
                  {
                    label: "Vulnerabilities",
                    value: "12",
                    icon: AlertTriangle,
                  },
                  {
                    label: "Skipped",
                    value: "4",
                    icon: Clock3,
                  },
                ].map((metric) => {
                  const Icon = metric.icon;

                  return (
                    <div
                      key={metric.label}
                      className="rounded-lg border border-border bg-background p-3 sm:p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted">
                          {metric.label}
                        </span>
                        <Icon size={15} className="text-muted" />
                      </div>

                      <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
                        {metric.value}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Dependency inventory */}
              <div className="mt-6 overflow-hidden rounded-lg border border-border">

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">
                      Dependency inventory
                    </h4>
                    <p className="mt-1 text-xs text-muted">
                      Review packages and their analysis status.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-2">
                      <Search size={13} className="text-muted" />
                      <span className="text-xs text-muted">Search</span>
                    </div>

                    <div className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-2">
                      <SlidersHorizontal size={13} className="text-muted" />
                      <span className="hidden text-xs text-muted sm:inline">
                        Filter
                      </span>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead className="bg-background text-muted">
                      <tr>
                        <th className="px-4 py-3 font-medium">Package</th>
                        <th className="px-4 py-3 font-medium">Version</th>
                        <th className="px-4 py-3 font-medium">Type</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {dependencies.map((dependency) => (
                        <tr
                          key={dependency.name}
                          className="border-t border-border"
                        >
                          <td className="px-4 py-4 font-mono font-medium text-foreground">
                            {dependency.name}
                          </td>

                          <td className="px-4 py-4 font-mono text-muted">
                            {dependency.version}
                          </td>

                          <td className="px-4 py-4 text-muted">
                            {dependency.type}
                          </td>

                          <td className="px-4 py-4">
                            {dependency.severity === "High" ? (
                              <Badge variant="high">High</Badge>
                            ) : dependency.severity === "Medium" ? (
                              <Badge variant="medium">Medium</Badge>
                            ) : (
                              <Badge variant="neutral">
                                {dependency.status}
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
                  <span className="text-xs text-muted">
                    Showing example dependency records
                  </span>

                  <span className="flex items-center gap-1 text-xs text-muted">
                    Example data
                    <ChevronDown size={13} />
                  </span>
                </div>
              </div>

              {/* Example findings */}
              <div className="mt-5 rounded-lg border border-border p-4">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="text-sm font-semibold text-foreground">
                    Security findings
                  </h4>

                  <Badge variant="danger">Example</Badge>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div>
                    <p className="font-mono text-xs font-semibold text-foreground">
                      lodash
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Known vulnerability advisory
                    </p>
                  </div>

                  <Badge variant="high">High severity</Badge>
                </div>
              </div>

              <p className="mt-5 text-xs leading-5 text-muted">
                Demonstration interface with illustrative records.
                Values do not represent a live scan.
              </p>
            </div>
          </div>
        </div>
        </Reveal>
      </Container>
    </section>
  );
}
