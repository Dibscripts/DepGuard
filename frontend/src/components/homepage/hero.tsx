
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  ShieldAlert,
  Package,
  CheckCircle2,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-20 pt-20 sm:pb-28 sm:pt-28">
      <Container>
        <div className="grid items-center gap-16 lg:grid-cols-[1fr_0.95fr]">

          {/* Hero content */}
          <div>
            <Badge variant="info" className="mb-6 gap-2 px-3 py-1.5">
              <ShieldCheck size={14} />
              Open-source dependency security
            </Badge>

            <h1 className="w-full max-w-2xl break-words text-4xl font-semibold leading-[1.12] tracking-[-0.045em] text-foreground sm:text-5xl lg:text-[64px]">
              Know your dependencies.
              <span className="text-primary">
                {" "}Secure your software.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-muted sm:text-lg">
              Discover known vulnerabilities, inspect open-source
              licenses, and identify outdated packages before they
              become problems.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
  href="/dashboard"
  className="inline-flex h-12 items-center justify-center gap-2 rounded-[8px] border border-transparent bg-primary px-6 text-base font-medium text-white transition-colors hover:bg-primary-hover"
>
  Start Scanning
  <ArrowRight size={17} />
</Link>

              <Link href="#features">
                <Button variant="outline" size="lg">
                  Explore Features
                </Button>
              </Link>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-success" />
                npm support
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-success" />
                Python support
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-success" />
                OSV vulnerability data
              </span>
            </div>
          </div>

          {/* Product preview */}
          <div className="relative">
            <div className="rounded-xl border border-border bg-surface p-5 shadow-[0_12px_50px_rgba(23,28,36,0.07)] sm:p-6">

              <div className="flex items-center justify-between border-b border-border pb-5">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Security overview
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Example dashboard preview
                  </p>
                </div>

                <Badge variant="success">Demo</Badge>
              </div>

              {/* Summary cards */}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-center justify-between">
                    <Package size={18} className="text-muted" />
                    <span className="text-xs text-muted">Packages</span>
                  </div>
                  <p className="mt-4 font-mono text-3xl font-semibold">
                    32
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Total dependencies
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-center justify-between">
                    <ShieldAlert size={18} className="text-danger" />
                    <span className="text-xs text-muted">Findings</span>
                  </div>
                  <p className="mt-4 font-mono text-3xl font-semibold">
                    12
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Example vulnerabilities
                  </p>
                </div>
              </div>

              {/* Severity breakdown */}
              <div className="mt-5 rounded-lg border border-border p-4">
                <p className="text-sm font-medium text-foreground">
                  Vulnerability severity
                </p>

                <div className="mt-5 space-y-4">
                  {[
                    { label: "Critical", count: 2, width: "20%", color: "bg-red-500" },
                    { label: "High", count: 4, width: "40%", color: "bg-orange-500" },
                    { label: "Medium", count: 4, width: "40%", color: "bg-yellow-500" },
                    { label: "Low", count: 2, width: "20%", color: "bg-blue-500" },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="text-muted">{item.label}</span>
                        <span className="font-mono font-medium text-foreground">
                          {item.count}
                        </span>
                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-secondary">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: item.width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 rounded-lg bg-surface-secondary px-3 py-3">
                <CheckCircle2 size={16} className="text-success" />
                <p className="text-xs text-muted">
                  Illustrative interface — not a live security scan.
                </p>
                <ArrowUpRight size={14} className="ml-auto text-muted" />
              </div>
            </div>
          </div>

        </div>
      </Container>
    </section>
  );
}
