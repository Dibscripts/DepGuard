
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
    background: "bg-red-50",
  },
  {
    number: "02",
    icon: FileWarning,
    title: "License uncertainty",
    description:
      "Without clear license information, understanding the obligations attached to third-party packages becomes difficult.",
    detail: "License visibility",
    color: "text-warning",
    background: "bg-amber-50",
  },
  {
    number: "03",
    icon: PackageSearch,
    title: "Outdated dependencies",
    description:
      "Older package versions can miss important fixes and improvements available in newer releases.",
    detail: "Version awareness",
    color: "text-primary",
    background: "bg-blue-50",
  },
];

export function ProblemSection() {
  return (
    <section className="py-24 sm:py-32">
      <Container>
        <div className="grid gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">

          {/* Section introduction */}
          <Reveal>
            <div>
              <SectionHeading
                eyebrow="THE CHALLENGE"
                title="Your dependencies can hide risks."
                description="Modern applications rely on third-party packages. Keeping track of their security, licenses and versions is an important part of maintaining reliable software."
              />

              <div className="mt-9 flex items-center gap-2 text-sm font-medium text-muted">
                <span className="h-px w-8 bg-primary" />
                One place to understand your dependencies.
              </div>
            </div>
          </Reveal>

          {/* Problem cards */}
          <div className="divide-y divide-border border-y border-border">
            {problems.map((problem, index) => {
              const Icon = problem.icon;

              return (
                <Reveal key={problem.number} delay={index * 0.12}>
                  <article className="group flex gap-5 py-7 sm:gap-7">
                    <span className="pt-1 font-mono text-xs text-muted">
                      {problem.number}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${problem.background} ${problem.color}`}
                        >
                          <Icon size={19} strokeWidth={1.8} />
                        </span>

                        <h3 className="text-lg font-semibold tracking-tight text-foreground">
                          {problem.title}
                        </h3>
                      </div>

                      <p className="mt-3 max-w-lg text-sm leading-7 text-muted">
                        {problem.description}
                      </p>

                      <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-muted">
                        {problem.detail}
                        <ArrowUpRight size={13} />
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
