
import {
  Database,
  Eye,
  ShieldCheck,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Reveal } from "@/components/ui/reveal";

const principles = [
  {
    number: "01",
    icon: Database,
    title: "Established vulnerability data",
    description:
      "DepGuard queries the Open Source Vulnerabilities (OSV) database to identify publicly documented security advisories.",
    label: "OSV DATABASE",
  },
  {
    number: "02",
    icon: Eye,
    title: "Transparent analysis",
    description:
      "Declared dependency specifications are distinguished from verified installed versions. Results include clear analysis statuses.",
    label: "CLEAR RESULTS",
  },
  {
    number: "03",
    icon: ShieldCheck,
    title: "Responsible reporting",
    description:
      "No advisory found does not guarantee that a dependency is secure. Results should be interpreted alongside their data limitations.",
    label: "RESPONSIBLE SECURITY",
  },
];

export function SecuritySection() {
  return (
    <section
      id="security"
      className="border-y border-border bg-surface-secondary/40 py-20 sm:py-28"
    >
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          <Reveal>
            <div>
              <SectionHeading
                eyebrow="SECURITY & TRANSPARENCY"
                title="Security insights you can interpret."
                description="Dependency security requires more than displaying vulnerability counts. DepGuard aims to make its data sources, analysis status and limitations clear."
              />

              <div className="mt-8 rounded-xl border border-success/20 bg-success/5 p-5 transition-colors duration-300 hover:border-success/40">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
                    <CheckCircle2 size={20} />
                  </div>

                  <h3 className="text-sm font-semibold text-foreground">
                    Transparency comes first
                  </h3>
                </div>

                <p className="mt-3 text-sm leading-7 text-muted">
                  Built around transparent data sources, responsible reporting
                  and understandable dependency analysis.
                </p>
              </div>
            </div>
          </Reveal>

          <div className="space-y-4">
            {principles.map((principle, index) => {
              const Icon = principle.icon;

              return (
                <Reveal key={principle.number} delay={index * 0.1}>
                  <article className="group rounded-xl border border-border bg-surface p-5 transition-all duration-300 ease-out hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg sm:p-6">
                    <div className="flex items-start gap-4 sm:gap-5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-secondary text-primary transition-all duration-300 group-hover:scale-110 group-hover:border-primary/30 group-hover:bg-primary/10">
                        <Icon size={21} strokeWidth={1.8} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-mono text-[11px] font-semibold tracking-wider text-primary">
                            PRINCIPLE {principle.number}
                          </span>

                          <ArrowUpRight
                            size={17}
                            className="shrink-0 text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                          />
                        </div>

                        <h3 className="mt-2 text-base font-semibold tracking-tight text-foreground transition-colors duration-300 group-hover:text-primary sm:text-lg">
                          {principle.title}
                        </h3>

                        <p className="mt-2 text-sm leading-7 text-muted">
                          {principle.description}
                        </p>

                        <div className="mt-4 border-t border-border pt-3">
                          <span className="text-[10px] font-semibold tracking-[0.12em] text-muted">
                            {principle.label}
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
