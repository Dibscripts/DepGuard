
"use client";

import Link from "next/link";
import { useState } from "react";
import { UserButton, useAuth } from "@clerk/nextjs";
import {
  ShieldCheck,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/* eslint-disable @next/next/no-html-link-for-pages -- Native anchors preserve stable root hash URLs during hydration. */

const navigationLinks = [
  { label: "Features", href: "/#features" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Security", href: "/#security" },
  { label: "FAQ", href: "/#faq" },
];

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isSignedIn } = useAuth();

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
              <a
                key={link.label}
                href={link.href}
                className="text-sm font-medium text-muted transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 sm:flex">
            <ThemeToggle />
            {!isSignedIn && (
              <>
              <Link
                href="/sign-in"
                className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
              >
                Create account
                <ArrowUpRight size={15} />
              </Link>
              </>
            )}
            {isSignedIn && (
              <>
                <Link
                  href="/dashboard"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  Open workspace
                  <ArrowUpRight size={15} />
                </Link>
                <UserButton />
              </>
            )}
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-2 sm:hidden">
            <ThemeToggle />
            {isSignedIn && <UserButton />}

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
                <a
                  key={link.label}
                  href={link.href}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-3 text-sm font-medium text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
                >
                  {link.label}
                </a>
              ))}

              {!isSignedIn && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link
                    href="/sign-in"
                    onClick={closeMenu}
                    className="inline-flex h-11 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/sign-up"
                    onClick={closeMenu}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                  >
                    Create account
                    <ArrowUpRight size={16} />
                  </Link>
                </div>
              )}
              {isSignedIn && (
                <Link
                  href="/dashboard"
                  onClick={closeMenu}
                  className="mt-3 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  Open workspace
                  <ArrowUpRight size={16} />
                </Link>
              )}
            </div>
          </div>
        )}
      </Container>
    </header>
  );
}
