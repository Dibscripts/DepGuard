
import {
  ShieldAlert,
  FileWarning,
  PackageSearch,
  ArrowUpRight,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Reveal } from "@/components/ui/reveal";

const problems = [
  {
    number: "01",
    icon: ShieldAlert,
    title: "Undetected vulnerabilities",
    description:
      "A dependency may contain known security vulnerabilities that are easy to overlook when managing packages manually.",
    detail: "Security visibility",
    color: "text-danger",
    background: "bg-red-50 dark:bg-red-400/10",
  },
  {
    number: "02",
    icon: FileWarning,
    title: "License uncertainty",
    description:
      "Without clear license information, understanding the obligations attached to third-party packages becomes difficult.",
    detail: "License visibility",
    color: "text-warning",
    background: "bg-amber-50 dark:bg-amber-400/10",
  },
  {
    number: "03",
    icon: PackageSearch,
    title: "Outdated dependencies",
    description:
      "Older package versions can miss important fixes and improvements available in newer releases.",
    detail: "Version awareness",
    color: "text-primary",
    background: "bg-primary/10",
  },
];

export function ProblemSection() {
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
          <Reveal>
            <div>
              <SectionHeading
                eyebrow="THE CHALLENGE"
                title="Your dependencies can hide risks."
                description="Modern applications rely on third-party packages. Keeping track of their security, licenses and versions is an important part of maintaining reliable software."
              />

              <div className="mt-8 flex items-center gap-3">
                <span className="h-px w-9 bg-primary" />
                <p className="text-sm font-medium text-muted">
                  One place to understand your dependencies.
                </p>
              </div>
            </div>
          </Reveal>

          <div className="space-y-4">
            {problems.map((problem, index) => {
              const Icon = problem.icon;

              return (
                <Reveal key={problem.number} delay={index * 0.1}>
                  <article className="group rounded-xl border border-border bg-surface p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg sm:p-6">
                    <div className="flex items-start gap-4 sm:gap-5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-secondary text-muted transition-colors duration-300 group-hover:border-primary/30 group-hover:text-primary">
                        <span className="font-mono text-xs font-semibold">
                          {problem.number}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-lg ${problem.background} ${problem.color} transition-transform duration-300 group-hover:scale-110`}
                          >
                            <Icon size={19} strokeWidth={1.8} />
                          </div>

                          <ArrowUpRight
                            size={17}
                            className="shrink-0 text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                          />
                        </div>

                        <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground transition-colors duration-300 group-hover:text-primary sm:text-lg">
                          {problem.title}
                        </h3>

                        <p className="mt-2 text-sm leading-7 text-muted">
                          {problem.description}
                        </p>

                        <div className="mt-4 border-t border-border pt-3">
                          <span className="text-xs font-medium text-muted">
                            {problem.detail}
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </Container>
    </section>
  );
}
