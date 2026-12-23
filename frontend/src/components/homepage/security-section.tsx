
import {
  Database,
  Eye,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Reveal } from "@/components/ui/reveal";

const principles = [
  {
    icon: Database,
    title: "Established vulnerability data",
    description:
      "DepGuard queries the Open Source Vulnerabilities database to identify publicly documented security advisories.",
  },
  {
    icon: Eye,
    title: "Transparent analysis",
    description:
      "Declared dependency specifications are distinguished from verified installed versions. Results include clear analysis statuses.",
  },
  {
    icon: ShieldCheck,
    title: "Responsible reporting",
    description:
      "No advisory found does not guarantee that a dependency is secure. Results should be interpreted alongside their data limitations.",
  },
];

export function SecuritySection() {
  return (
    <section
      id="security"
      className="border-y border-border bg-surface-secondary/40 py-24 sm:py-32"
    >
      <Container>
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">

          <Reveal>
            <div>
              <SectionHeading
                eyebrow="SECURITY & TRANSPARENCY"
                title="Security insights you can interpret."
                description="Dependency security requires more than displaying vulnerability counts. DepGuard aims to make its data sources, analysis status and limitations clear."
              />

              <div className="mt-9 flex items-start gap-3 rounded-lg border border-border bg-surface p-4">
                <CheckCircle2
                  size={19}
                  className="mt-0.5 shrink-0 text-success"
                />

                <p className="text-sm leading-6 text-muted">
                  Built around transparency, responsible reporting and
                  understandable dependency analysis.
                </p>
              </div>
            </div>
          </Reveal>

          <div className="space-y-0 divide-y divide-border border-y border-border">
            {principles.map((principle, index) => {
              const Icon = principle.icon;

              return (
                <Reveal key={principle.title} delay={index * 0.12}>
                  <article className="flex gap-5 py-7 sm:gap-6">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary">
                      <Icon size={20} strokeWidth={1.8} />
                    </div>

                    <div>
                      <span className="font-mono text-xs text-muted">
                        PRINCIPLE 0{index + 1}
                      </span>

                      <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground">
                        {principle.title}
                      </h3>

                      <p className="mt-3 max-w-lg text-sm leading-7 text-muted">
                        {principle.description}
                      </p>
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
