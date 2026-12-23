
"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ShieldCheck,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const navigationLinks = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#workflow" },
  { label: "Security", href: "#security" },
  { label: "FAQ", href: "#faq" },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
      <Container>
        <nav
          aria-label="Main navigation"
          className="flex h-[72px] items-center justify-between"
        >
          {/* Brand */}
          <Link
            href="/"
            onClick={closeMenu}
            className="flex items-center gap-2.5"
            aria-label="DepGuard homepage"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <ShieldCheck size={21} strokeWidth={2.2} />
            </span>

            <span className="text-xl font-semibold tracking-tight text-foreground">
              DepGuard
              <span className="text-primary">.</span>
            </span>
          </Link>

          {/* Desktop navigation */}
          <div className="hidden items-center gap-8 md:flex">
            {navigationLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-sm font-medium text-muted transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 sm:flex">
            <ThemeToggle />

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
            >
              Start Scanning
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-2 sm:hidden">
            <ThemeToggle />

            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-surface-secondary md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={
                menuOpen
                  ? "Close navigation menu"
                  : "Open navigation menu"
              }
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </nav>

        {/* Mobile navigation */}
        {menuOpen && (
          <div
            id="mobile-navigation"
            className="border-t border-border py-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navigationLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-3 text-sm font-medium text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
                >
                  {link.label}
                </Link>
              ))}

              <Link
                href="/dashboard"
                onClick={closeMenu}
                className="mt-3 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
              >
                Start Scanning
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </Container>
    </header>
  );
}
