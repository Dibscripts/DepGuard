
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Menu,
  X,
  LayoutDashboard,
  ScanSearch,
  History,
  Settings,
  ArrowUpRight,
} from "lucide-react";

import { ThemeToggle } from "@/components/ui/theme-toggle";

const navigation = [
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

const pageTitles: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/scans": "New Scan",
  "/dashboard/history": "Scan History",
  "/dashboard/settings": "Settings",
};

export function Topbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const pageTitle =
  pathname.startsWith("/dashboard/history/") &&
  pathname !== "/dashboard/history"
    ? "Scan Details"
    : pageTitles[pathname] ?? "Dashboard";

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">

      <div className="flex h-[72px] items-center justify-between px-5 sm:px-8">

        {/* Page title */}
        <div>
          <p className="text-xs text-muted">Workspace</p>

          <h1 className="mt-1 text-lg font-semibold tracking-tight text-foreground">
            {pageTitle}
          </h1>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <span className="hidden text-xs font-medium text-muted sm:block">
            DepGuard Workspace
          </span>

          <ThemeToggle />

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            aria-controls="dashboard-mobile-navigation"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-surface-secondary md:hidden"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      {menuOpen && (
        <div
          id="dashboard-mobile-navigation"
          className="border-t border-border bg-surface px-5 py-4 md:hidden"
        >
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            Workspace navigation
          </p>

          <nav aria-label="Mobile dashboard navigation" className="space-y-1">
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
