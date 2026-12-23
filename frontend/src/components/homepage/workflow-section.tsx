
import {
  FileUp,
  ListTree,
  SearchCheck,
  ChartNoAxesCombined,
  ArrowRight,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Reveal } from "@/components/ui/reveal";

const steps = [
  {
    number: "01",
    icon: FileUp,
    title: "Upload your manifest",
    description:
      "Upload your package.json or requirements.txt file to begin analyzing your project's dependencies.",
    tag: "Input",
  },
  {
    number: "02",
    icon: ListTree,
    title: "Parse dependencies",
    description:
      "DepGuard extracts package names, declared versions and dependency types from your manifest.",
    tag: "Extraction",
  },
  {
    number: "03",
    icon: SearchCheck,
    title: "Analyze packages",
    description:
      "Check known vulnerabilities and gather available package information from external data sources.",
    tag: "Analysis",
  },
  {
    number: "04",
    icon: ChartNoAxesCombined,
    title: "Review results",
    description:
      "Explore vulnerability findings, severity summaries and dependency information in one place.",
    tag: "Insights",
  },
];

export function WorkflowSection() {
  return (
    <section
      id="workflow"
      className="border-y border-border bg-surface/50 py-24 sm:py-32"
    >
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="HOW IT WORKS"
            title="From manifest to meaningful insights."
            description="Four straightforward steps to understand the security and maintenance status of your software dependencies."
            align="center"
          />
        </Reveal>

        <div className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <Reveal key={step.number} delay={index * 0.12}>
                <article className="relative h-full">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-muted">
                      STEP {step.number}
                    </span>

                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-primary">
                      <Icon size={19} strokeWidth={1.8} />
                    </span>
                  </div>

                  <div className="mt-7">
                    <h3 className="text-lg font-semibold tracking-tight text-foreground">
                      {step.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-muted">
                      {step.description}
                    </p>
                  </div>

                  <div className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-muted">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {step.tag}
                  </div>

                  {index !== steps.length - 1 && (
                    <ArrowRight
                      size={16}
                      className="absolute -right-6 top-3 hidden text-border lg:block"
                    />
                  )}
                </article>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
