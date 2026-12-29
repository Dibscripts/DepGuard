
import {
  FileUp,
  ListTree,
  SearchCheck,
  ChartNoAxesCombined,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Reveal } from "@/components/ui/reveal";

const steps = [
  {
    number: "01",
    icon: FileUp,
    title: "Provide your project",
    description:
      "Upload a supported dependency manifest or enter a public GitHub repository URL to start a scan.",
    tag: "Project Input",
  },
  {
    number: "02",
    icon: ListTree,
    title: "Extract dependencies",
    description:
      "DepGuard identifies packages, declared versions and dependency details from supported manifest and lock files.",
    tag: "Dependency Parsing",
  },
  {
    number: "03",
    icon: SearchCheck,
    title: "Analyze dependencies",
    description:
      "Check packages for known vulnerabilities, license information and available newer versions.",
    tag: "Security Analysis",
  },
  {
    number: "04",
    icon: ChartNoAxesCombined,
    title: "Explore scan results",
    description:
      "Review security findings, severity breakdowns, license details and outdated packages in your dashboard.",
    tag: "Reports & Insights",
  },
];

export function WorkflowSection() {
  return (
    <section
      id="workflow"
      className="border-y border-border bg-surface/50 py-20 sm:py-28"
    >
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="HOW IT WORKS"
            title="From project to actionable insights."
            description="Understand your dependencies through a simple workflow that brings vulnerability, license and maintenance analysis together."
            align="center"
          />
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <Reveal key={step.number} delay={index * 0.1}>
                <article className="group relative h-full rounded-xl border border-border bg-surface p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold tracking-wider text-primary">
                      {step.number}
                    </span>

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface-secondary text-primary transition-all duration-300 group-hover:scale-110 group-hover:border-primary/30 group-hover:bg-primary/10">
                      <Icon size={20} strokeWidth={1.8} />
                    </div>
                  </div>

                  <div className="mt-7">
                    <h3 className="text-base font-semibold tracking-tight text-foreground transition-colors duration-300 group-hover:text-primary sm:text-lg">
                      {step.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-muted">
                      {step.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-2 border-t border-border pt-4">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />

                    <span className="text-xs font-medium text-muted">
                      {step.tag}
                    </span>
                  </div>

                  {index !== steps.length - 1 && (
                    <div className="absolute -right-4 top-10 z-10 hidden h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-muted transition-colors duration-300 group-hover:text-primary lg:flex">
                      <ArrowRight size={15} />
                    </div>
                  )}
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.35}>
          <div className="mt-9 flex justify-center">
            <Link
              href="/how-it-works"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-surface px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              Read the guide
              <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
