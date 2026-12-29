
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WorkspaceSwitcher } from "@/components/workspace/workspace-selector";
import type { ServerIdentity } from "@/lib/server-identity";
import {
  ShieldCheck,
  LayoutDashboard,
  ScanSearch,
  FolderKanban,
  History,
  Settings,
  ArrowUpRight,
  Users,
} from "lucide-react";

const memberNavigation = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "New Scan",
    href: "/dashboard/scans",
    icon: ScanSearch,
  },
  {
    label: "Projects",
    href: "/dashboard/projects",
    icon: FolderKanban,
  },
  {
    label: "Scan History",
    href: "/dashboard/history",
    icon: History,
  },
  {
    label: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
  },
];

const adminNavigation = [
  { label: "Admin overview", href: "/admin", icon: LayoutDashboard },
  { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
  { label: "New scan", href: "/dashboard/scans", icon: ScanSearch },
  { label: "Scan history", href: "/dashboard/history", icon: History },
  { label: "Team", href: "/admin/team", icon: Users },
  { label: "Workspace settings", href: "/admin/settings", icon: Settings },
];

export function Sidebar({ identity }: { identity: ServerIdentity }) {
  const pathname = usePathname();
  const role = identity.role ?? "MEMBER";
  const navigation = role === "ADMIN" ? adminNavigation : memberNavigation;

  return (
    <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
      {/* Brand */}
      <div className="flex h-[72px] items-center gap-3 border-b border-border px-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
          <ShieldCheck size={21} />
        </span>

        <span className="text-lg font-semibold tracking-tight text-foreground">
          DepGuard
          <span className="text-primary">.</span>
        </span>
      </div>

      <div className="px-4 pt-4">
        {role === "ADMIN" ? (
          <div className="rounded-lg border border-border bg-background px-3 py-2.5">
            <p className="truncate text-xs font-medium text-foreground" title={identity.active_workspace_name ?? undefined}>
              {identity.active_workspace_name ?? "Admin workspace"}
            </p>
            <Link href="/admin/workspaces" className="mt-1 block text-[11px] font-medium text-primary hover:underline">
              Manage workspaces
            </Link>
          </div>
        ) : (
          <WorkspaceSwitcher
            workspaces={identity.workspaces}
            activeWorkspaceId={identity.active_workspace_id!}
            allowCreateWorkspace
            showSingleWorkspaceAsLabel
          />
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 px-4 py-7">
        <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          {role === "ADMIN" ? "Administration" : "Workspace"}
        </p>

        <nav aria-label="Dashboard navigation" className="space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;

            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-surface-secondary text-primary"
                    : "text-muted hover:bg-surface-secondary hover:text-foreground"
                }`}
              >
                <Icon size={18} strokeWidth={1.8} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="border-t border-border p-4">
        <Link
          href="/"
          className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
        >
          Back to homepage
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </aside>
  );
}
