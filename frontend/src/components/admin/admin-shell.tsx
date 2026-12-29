"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { LayoutDashboard, FolderKanban, ScanSearch, History, Users, Settings, ShieldCheck, ClipboardList, Trash2, Building2 } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import type { ServerIdentity } from "@/lib/server-identity";

const links = [
  { label: "Admin overview", href: "/admin", icon: LayoutDashboard },
  { label: "Workspaces", href: "/admin/workspaces", icon: Building2 },
  { label: "Projects", href: "/dashboard/projects", icon: FolderKanban },
  { label: "New scan", href: "/dashboard/scans", icon: ScanSearch },
  { label: "Scan history", href: "/dashboard/history", icon: History },
  { label: "Team", href: "/admin/team", icon: Users },
  { label: "Audit history", href: "/admin/audit", icon: ClipboardList },
  { label: "Scan cleanup", href: "/admin/cleanup", icon: Trash2 },
  { label: "Workspace settings", href: "/admin/settings", icon: Settings },
];

export function AdminShell({ children, identity }: { children: React.ReactNode; identity: ServerIdentity }) {
  const pathname = usePathname();
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
        <Link href="/admin" className="flex h-[72px] items-center gap-3 border-b border-border px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white"><ShieldCheck size={21} /></span>
          <span className="text-lg font-semibold tracking-tight text-foreground">DepGuard<span className="text-primary">.</span></span>
        </Link>
        <div className="flex-1 px-4 py-7">
          <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Workspace administration</p>
          <nav aria-label="Admin navigation" className="space-y-1">
            {links.map(({ label, href, icon: Icon }) => {
              const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
              return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${active ? "bg-surface-secondary text-primary" : "text-muted hover:bg-surface-secondary hover:text-foreground"}`}><Icon size={18} />{label}</Link>;
            })}
          </nav>
        </div>
        <div className="border-t border-border p-4"><Link href="/" className="block rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface-secondary">Back to homepage</Link></div>
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-border bg-background px-5 sm:px-8">
          <div><p className="text-xs text-muted">Admin panel</p><h1 className="mt-1 text-lg font-semibold text-foreground">Workspace administration</h1></div>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-56 truncate text-xs font-medium text-muted sm:block" title={identity.active_workspace_name ?? undefined}>
              {identity.active_workspace_name ?? "Workspace"}
            </span>
            <ThemeToggle />
            <UserButton />
          </div>
        </header>
        <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto border-b border-border bg-surface px-4 py-2 md:hidden">
          {links.map(({ label, href }) => <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium text-muted hover:bg-surface-secondary hover:text-foreground">{label}</Link>)}
        </nav>
        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-8 sm:px-8 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
