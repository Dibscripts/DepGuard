
import {
  Package,
  ShieldCheck,
  Scale,
  ArrowUpRight,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { Reveal } from "@/components/ui/reveal";

const technologies = [
  {
    name: "npm",
    description: "JavaScript package ecosystem",
    category: "PACKAGE ECOSYSTEM",
    icon: Package,
    iconText: "npm",
    color: "text-red-600 dark:text-red-400",
    background: "bg-red-50 dark:bg-red-400/10",
  },
  {
    name: "PyPI",
    description: "Python package ecosystem",
    category: "PACKAGE ECOSYSTEM",
    icon: Package,
    iconText: "Py",
    color: "text-blue-600 dark:text-blue-400",
    background: "bg-blue-50 dark:bg-blue-400/10",
  },
  {
    name: "OSV",
    description: "Open-source vulnerability database",
    category: "SECURITY INTELLIGENCE",
    icon: ShieldCheck,
    iconText: "OSV",
    color: "text-primary",
    background: "bg-primary/10",
  },
  {
    name: "SPDX",
    description: "Standardized software license identifiers",
    category: "OPEN STANDARD",
    icon: Scale,
    iconText: "SPDX",
    color: "text-emerald-600 dark:text-emerald-400",
    background: "bg-emerald-50 dark:bg-emerald-400/10",
  },
];

export function TechnologyStrip() {
  return (
    <section className="border-y border-border bg-surface-secondary/40 py-20 sm:py-24">
      <Container>
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              Technology ecosystem
            </span>

            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Built on trusted foundations.
            </h2>

            <p className="mt-3 text-sm leading-7 text-muted">
              DepGuard brings together established package ecosystems,
              security intelligence and open-source standards.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {technologies.map((technology, index) => {
            const Icon = technology.icon;

            return (
              <Reveal
                key={technology.name}
                delay={index * 0.08}
                className="h-full"
              >
                <article className="group h-full rounded-xl border border-border bg-surface p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg">
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${technology.background} ${technology.color} transition-transform duration-300 group-hover:scale-110`}
                    >
                      <Icon size={22} strokeWidth={1.8} />
                    </div>

                    <ArrowUpRight
                      size={17}
                      className="text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </div>

                  <div className="mt-6">
                    <span className="text-[9px] font-semibold tracking-[0.12em] text-muted">
                      {technology.category}
                    </span>

                    <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground transition-colors duration-300 group-hover:text-primary">
                      {technology.name}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-muted">
                      {technology.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-border pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted">
                        Technology foundation
                      </span>

                      <span className={`font-mono text-xs font-semibold ${technology.color}`}>
                        {technology.iconText}
                      </span>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
