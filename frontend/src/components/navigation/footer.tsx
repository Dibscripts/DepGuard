
import Link from "next/link";
import { ShieldCheck, GitBranch, ArrowUpRight } from "lucide-react";

import { Container } from "@/components/layout/container";

const footerGroups = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/#features" },
      { label: "How it works", href: "/how-it-works" },
      { label: "Security", href: "/#security" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Supported files",
    links: [
      { label: "package.json", href: "/#ecosystems" },
      { label: "package-lock.json", href: "/#ecosystems" },
      { label: "requirements.txt", href: "/#ecosystems" },
      { label: "poetry.lock", href: "/#ecosystems" },
      { label: "Pipfile.lock", href: "/#ecosystems" },
      { label: "uv.lock", href: "/#ecosystems" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <Container>
        <div className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">

          {/* Brand */}
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
                <ShieldCheck size={20} />
              </span>

              <span className="text-xl font-semibold tracking-tight text-foreground">
                DepGuard
                <span className="text-primary">.</span>
              </span>
            </Link>

            <p className="mt-5 text-sm leading-7 text-muted">
              An open-source dependency security auditor designed
              to help developers understand vulnerabilities,
              package information and dependency risks.
            </p>

            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-primary"
            >
              <GitBranch size={17} />
              GitHub
              <ArrowUpRight size={14} />
            </a>
          </div>

          {/* Link groups */}
          {footerGroups.map((group) => (
            <div key={group.title}>
              <h3 className="text-sm font-semibold text-foreground">
                {group.title}
              </h3>

              <ul className="mt-5 space-y-4">
                {group.links.map((link) => {
                  const isHomepageSectionLink = link.href.startsWith("/#");

                  return (
                    <li key={link.label}>
                      {isHomepageSectionLink ? (
                        <a
                          href={link.href}
                          className="text-sm text-muted transition-colors hover:text-foreground"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="text-sm text-muted transition-colors hover:text-foreground"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* Copyright */}
        <div className="flex flex-col gap-3 border-t border-border py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            © 2026 DepGuard. All rights reserved.
          </p>

          <p className="text-xs text-muted">
            Built for developers, with security in mind.
          </p>
        </div>
      </Container>
    </footer>
  );
}
