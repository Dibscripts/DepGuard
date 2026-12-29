
import {
  ShieldAlert,
  Scale,
  PackageSearch,
  History,
  FileDown,
  Layers3,
  ArrowUpRight,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Reveal } from "@/components/ui/reveal";

const features = [
  {
    icon: ShieldAlert,
    title: "Vulnerability detection",
    description:
      "Identify known security advisories affecting your declared dependency versions using the OSV vulnerability database.",
    label: "Security",
  },
  {
    icon: Scale,
    title: "License analysis",
    description:
      "Inspect available package license information and identify unknown or ambiguous licenses that need review.",
    label: "Compliance visibility",
  },
  {
    icon: PackageSearch,
    title: "Version awareness",
    description:
      "Discover newer package releases and identify dependencies that may need updating.",
    label: "Maintenance",
  },
  {
    icon: History,
    title: "Scan history",
    description:
      "Keep a record of previous scans and revisit their dependency and vulnerability findings.",
    label: "Tracking",
  },
  {
    icon: FileDown,
    title: "Exportable reports",
    description:
      "Export scan summaries and dependency findings into useful report formats.",
    label: "Reporting",
  },
  {
    icon: Layers3,
    title: "Dependency inventory",
    description:
      "Understand your project's dependencies, declared versions and analysis status in one place.",
    label: "Visibility",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-24 py-24 sm:py-32">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="CORE CAPABILITIES"
            title="Understand every layer of your dependencies."
            description="DepGuard brings dependency security and maintenance information together in one focused workspace."
          />
        </Reveal>

        <div className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <Reveal
                key={feature.title}
                delay={(index % 3) * 0.1}
                className="h-full"
              >
                <article className="group h-full bg-surface p-7 transition-colors duration-300 ease-out hover:bg-surface-secondary/70 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-primary transition-all duration-300 ease-out group-hover:border-primary/40 group-hover:bg-primary/10">
                      <Icon
                        size={19}
                        strokeWidth={1.8}
                        className="transition-transform duration-300 ease-out group-hover:scale-110"
                      />
                    </span>

                    <ArrowUpRight
                      size={17}
                      className="text-muted transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </div>

                  <h3 className="mt-7 text-lg font-semibold tracking-tight text-foreground transition-colors duration-300 group-hover:text-primary">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-muted">
                    {feature.description}
                  </p>

                  <div className="mt-6">
                    <span className="text-xs font-medium text-primary">
                      {feature.label}
                    </span>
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
