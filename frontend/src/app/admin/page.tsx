"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, FolderKanban, Users, ShieldAlert, ArrowRight, RefreshCw } from "lucide-react";
import { getProjects, getScanHistory, getWorkspaceMembers, type Project, type ScanHistoryItem, type WorkspaceMember } from "@/lib/api";

export default function AdminOverviewPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [scans, setScans] = useState<ScanHistoryItem[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getProjects(true), getScanHistory(), getWorkspaceMembers()])
      .then(([projectData, scanData, memberData]) => {
        if (!active) return;
        setProjects(projectData);
        setScans(scanData);
        setMembers(memberData);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load workspace overview.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const findings = scans.reduce((sum, scan) => sum + Number(scan.vulnerability_summary?.total ?? 0), 0);
  const cards = [
    { label: "Projects", value: projects.length, icon: FolderKanban, href: "/dashboard/projects" },
    { label: "Saved scans", value: scans.length, icon: Activity, href: "/dashboard/history" },
    { label: "Workspace members", value: members.length, icon: Users, href: "/admin/team" },
    { label: "Findings in saved scans", value: findings, icon: ShieldAlert, href: "/dashboard/history" },
  ];

  return <div className="mx-auto max-w-7xl space-y-8">
    <div><p className="text-sm font-medium text-primary">Administration</p><h2 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Workspace overview</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted">Manage workspace access and review its projects and scan activity.</p></div>
    {error && <div role="alert" className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">{error}</div>}
    <section aria-label="Workspace summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, href }) => <Link key={label} href={href} className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary/30"><div className="flex items-center justify-between"><p className="text-sm text-muted">{label}</p><Icon size={19} className="text-primary" /></div><p className="mt-4 text-3xl font-semibold tabular-nums text-foreground">{loading ? "—" : value}</p><span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">Open <ArrowRight size={14} /></span></Link>)}
    </section>
    <section className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h3 className="font-semibold text-foreground">Recent workspace scans</h3><p className="mt-1 text-xs text-muted">Recent activity across projects and standalone scans.</p></div><Link href="/dashboard/history" className="text-sm font-semibold text-primary">View history</Link></div>
      {loading ? <p className="p-8 text-sm text-muted">Loading workspace activity…</p> : scans.length === 0 ? <p className="p-8 text-sm text-muted">No scans have been saved in this workspace yet.</p> : <ul className="divide-y divide-border">{scans.slice(0, 6).map((scan) => <li key={scan.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="font-medium text-foreground">{scan.filename}</p><p className="mt-1 text-xs text-muted">Scan #{scan.id} · {new Date(scan.created_at).toLocaleString()}</p></div><div className="flex items-center gap-4 text-xs"><span className="text-muted">{scan.total_dependencies} dependencies</span><span className="rounded-full bg-surface-secondary px-2.5 py-1 font-semibold text-foreground">{scan.status}</span><Link href={`/dashboard/history/${scan.id}`} className="font-semibold text-primary">Details</Link></div></li>)}</ul>}
    </section>
    <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-secondary/40 p-4 text-sm text-muted"><RefreshCw size={17} className="mt-0.5 shrink-0 text-primary" /><p>Scan and finding totals include historical records. Use project pages for current project risk, based on each project’s latest completed scan.</p></div>
  </div>;
}
