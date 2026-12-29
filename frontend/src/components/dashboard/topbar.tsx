
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Menu,
  X,
  LayoutDashboard,
  ScanSearch,
  FolderKanban,
  History,
  Settings,
  ArrowUpRight,
  Users,
  Building2,
} from "lucide-react";

import { ThemeToggle } from "@/components/ui/theme-toggle";
import { WorkspaceSwitcher } from "@/components/workspace/workspace-selector";
import { UserButton } from "@clerk/nextjs";
import type { ServerIdentity } from "@/lib/server-identity";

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
  { label: "Workspaces", href: "/admin/workspaces", icon: Building2 },
  { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
  { label: "New scan", href: "/dashboard/scans", icon: ScanSearch },
  { label: "Scan history", href: "/dashboard/history", icon: History },
  { label: "Team", href: "/admin/team", icon: Users },
  { label: "Workspace settings", href: "/admin/settings", icon: Settings },
];

const pageTitles: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/scans": "New Scan",
  "/dashboard/projects": "Projects",
  "/dashboard/history": "Scan History",
  "/dashboard/settings": "Settings",
  "/dashboard/team": "Team",
  "/admin": "Admin overview",
  "/admin/workspaces": "Workspaces",
  "/admin/team": "Team",
  "/admin/settings": "Workspace settings",
};

export function Topbar({ identity }: { identity: ServerIdentity }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const role = identity.role;
  const activeWorkspace = identity.workspaces.find(
    (workspace) => workspace.workspace_id === identity.active_workspace_id,
  );
  const activeWorkspaceName = activeWorkspace?.workspace_name ?? identity.active_workspace_name ?? "Workspace";

  const pageTitle =
    pathname.startsWith("/dashboard/history/") &&
    pathname !== "/dashboard/history"
      ? "Scan Details"
      : pathname.startsWith("/dashboard/projects/")
        ? "Project Details"
        : pageTitles[pathname] ?? "Dashboard";

  const closeMenu = () => setMenuOpen(false);
  const navigation = role === "ADMIN" ? adminNavigation : memberNavigation;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="flex h-[72px] items-center justify-between px-5 sm:px-8">

        {/* Page Title */}
        <div>
          <p className="text-xs text-muted">Workspace</p>

          <h1 className="mt-1 text-lg font-semibold tracking-tight text-foreground">
            {pageTitle}
          </h1>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <span className="hidden text-xs font-medium text-muted sm:block">
            {role === "ADMIN" ? "Admin · Managing" : "Member"} · {activeWorkspaceName}
          </span>

          {role !== "ADMIN" && identity.workspaces.length > 1 && (
            <div className="hidden sm:block">
              <WorkspaceSwitcher
                workspaces={identity.workspaces}
                activeWorkspaceId={identity.active_workspace_id!}
                allowCreateWorkspace
              />
            </div>
          )}

          <ThemeToggle />
          <UserButton />

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={
              menuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            aria-controls="dashboard-mobile-navigation"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-surface-secondary md:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div
          id="dashboard-mobile-navigation"
          className="border-t border-border bg-surface px-5 py-4 md:hidden"
        >
          <div className="mb-4 border-b border-border pb-4">
            <p className="mb-2 px-3 text-xs font-medium text-muted">Active workspace</p>
            {role === "ADMIN" ? (
              <div className="px-3">
                <p className="truncate text-sm font-medium text-foreground">{activeWorkspaceName}</p>
                <Link href="/admin/workspaces" onClick={closeMenu} className="mt-1 inline-block text-xs font-medium text-primary">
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

          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            {role === "ADMIN" ? "Administration" : "Workspace navigation"}
          </p>

          <nav
            aria-label="Mobile dashboard navigation"
            className="space-y-1"
          >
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
                  onClick={closeMenu}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                    active
                      ? "bg-surface-secondary text-primary"
                      : "text-muted hover:bg-surface-secondary hover:text-foreground"
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-border pt-3">
            <Link
              href="/"
              onClick={closeMenu}
              className="flex items-center justify-between rounded-lg px-3 py-3 text-sm font-medium text-muted hover:bg-surface-secondary hover:text-foreground"
            >
              Back to homepage
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
