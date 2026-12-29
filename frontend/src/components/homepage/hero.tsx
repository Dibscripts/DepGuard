
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  Package,
  Code2,
  Database,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { Badge } from "@/components/ui/badge";
import { ScanStartLink } from "@/components/homepage/scan-start-link";
import { HeroTypewriter } from "@/components/homepage/hero-typewriter";

const ecosystemNodes = [
  {
    name: "npm",
    type: "npm",
    position: "left-[4%] top-[8%]",
    color: "text-red-600 dark:text-red-400",
    background: "bg-red-50 dark:bg-red-400/10",
  },
  {
    name: "Python",
    type: "python",
    position: "right-[4%] top-[8%]",
    color: "text-blue-600 dark:text-blue-400",
    background: "bg-blue-50 dark:bg-blue-400/10",
  },
  {
    name: "GitHub",
    type: "github",
    position: "left-[-2%] top-[40%]",
    color: "text-foreground",
    background: "bg-surface-secondary",
  },
  {
    name: "OSV",
    type: "osv",
    position: "right-[-2%] top-[40%]",
    color: "text-primary",
    background: "bg-primary/10",
  },
  {
    name: "PyPI",
    type: "pypi",
    position: "left-[12%] bottom-[5%]",
    color: "text-blue-600 dark:text-blue-400",
    background: "bg-blue-50 dark:bg-blue-400/10",
  },
  {
    name: "Packages",
    type: "packages",
    position: "right-[12%] bottom-[5%]",
    color: "text-primary",
    background: "bg-primary/10",
  },
];

function EcosystemIcon({ type }: { type: string }) {
  switch (type) {
    case "npm":
      return (
        <span className="font-mono text-lg font-black tracking-tight">
          npm
        </span>
      );

    case "python":
      return (
        <span className="text-lg font-bold">
          Py
        </span>
      );

    case "github":
      return <Code2 size={25} strokeWidth={1.8} />;

    case "osv":
      return (
        <span className="font-mono text-lg font-bold tracking-tight">
          OSV
        </span>
      );

    case "pypi":
      return <Database size={24} strokeWidth={1.8} />;

    default:
      return <Package size={25} strokeWidth={1.8} />;
  }
}

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden pb-20 pt-16 sm:pb-28 sm:pt-24">
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-0 -z-10 h-[550px] w-[550px] rounded-full bg-primary/5 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 bottom-0 -z-10 h-80 w-80 rounded-full bg-primary/5 blur-3xl"
      />

      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-8">

          {/* Hero content */}
          <div className="relative z-10">
            <Badge variant="info" className="mb-6 gap-2 px-3 py-1.5">
              <ShieldCheck size={14} />
              Open-source dependency security
            </Badge>

            <h1 className="w-full max-w-2xl break-words text-4xl font-semibold leading-[1.12] tracking-[-0.045em] text-foreground sm:text-5xl lg:text-[64px]">
              Know your dependencies.
              <HeroTypewriter />
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-muted sm:text-lg">
              Discover known vulnerabilities, inspect open-source
              licenses, and identify outdated packages before they
              become problems.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <ScanStartLink className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-base font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2" />

              <Link
                href="#features"
                className="inline-flex h-12 items-center justify-center rounded-lg border border-border bg-surface px-6 text-base font-medium text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-surface-secondary active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Explore Features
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

          {/* Dependency ecosystem illustration */}
          <div className="relative mx-auto w-full max-w-[560px]">
            <div className="relative aspect-square w-full">

              {/* Soft circular background */}
              <div className="absolute inset-[8%] rounded-full bg-primary/[0.06] blur-2xl" />

              {/* Orbit rings */}
              <div className="absolute inset-[13%] rounded-full border border-dashed border-primary/25" />

              <div className="absolute inset-[23%] rounded-full border border-primary/15" />

              {/* Blue ecosystem connections */}
              <svg
                viewBox="0 0 500 500"
                fill="none"
                className="pointer-events-none absolute inset-0 h-full w-full text-primary"
                aria-hidden="true"
              >
                <circle
                  cx="250"
                  cy="250"
                  r="185"
                  stroke="currentColor"
                  strokeOpacity="0.24"
                  strokeWidth="1.5"
                  strokeDasharray="5 7"
                />

                <circle
                  cx="250"
                  cy="250"
                  r="125"
                  stroke="currentColor"
                  strokeOpacity="0.12"
                />

                <path
                  d="M250 65 L250 165 M435 250 L335 250 M250 435 L250 335 M65 250 L165 250"
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeDasharray="4 6"
                />

                {[
                  [250, 65],
                  [435, 250],
                  [250, 435],
                  [65, 250],
                  [120, 120],
                  [380, 120],
                  [120, 380],
                  [380, 380],
                ].map(([cx, cy], index) => (
                  <circle
                    key={index}
                    cx={cx}
                    cy={cy}
                    r="4"
                    fill="currentColor"
                    fillOpacity="0.45"
                  />
                ))}
              </svg>

              {/* Ecosystem nodes */}
              {ecosystemNodes.map((node) => (
                <div
                  key={node.name}
                  className={`absolute z-20 ${node.position}`}
                >
                  <div
                    className={`group flex h-[66px] min-w-[66px] items-center justify-center rounded-2xl border border-border bg-surface px-4 shadow-[0_8px_25px_rgba(49,94,202,0.10)] transition-all duration-300 hover:-translate-y-1 hover:scale-105 hover:border-primary/40 hover:shadow-lg`}
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${node.background} ${node.color} transition-transform duration-300 group-hover:scale-110`}
                    >
                      <EcosystemIcon type={node.type} />
                    </div>
                  </div>

                  <span className="mt-2 block text-center text-[10px] font-medium text-muted">
                    {node.name}
                  </span>
                </div>
              ))}

              {/* Central security shield */}
              <div className="absolute left-1/2 top-1/2 z-30 flex h-36 w-36 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[32px] border border-primary/25 bg-surface shadow-[0_15px_50px_rgba(49,94,202,0.18)] transition-all duration-500 hover:scale-105 hover:shadow-[0_18px_55px_rgba(49,94,202,0.24)] sm:h-40 sm:w-40">
                <div className="absolute inset-3 rounded-[25px] bg-primary/[0.07]" />

                <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-primary shadow-lg shadow-primary/30 sm:h-28 sm:w-28">
                  <ShieldCheck
                    size={58}
                    strokeWidth={1.6}
                    className="text-white"
                  />
                </div>
              </div>

            </div>

            <p className="mt-1 text-center text-xs text-muted">
              One place to understand your dependency ecosystem.
            </p>
          </div>

        </div>
      </Container>
    </section>
  );
}
