
import {
  Braces,
  FileCode2,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/ui/reveal";

const ecosystems = [
  {
    name: "JavaScript / Node.js",
    file: "package.json",
    description:
      "Analyze dependencies, development dependencies, optional dependencies and peer dependencies.",
    icon: Braces,
    language: "JavaScript",
    color: "text-yellow-600",
    background: "bg-yellow-50",
  },
  {
    name: "Python",
    file: "requirements.txt",
    description:
      "Extract Python package requirements and declared version specifications for analysis.",
    icon: FileCode2,
    language: "Python",
    color: "text-blue-600",
    background: "bg-blue-50",
  },
];

export function EcosystemsSection() {
  return (
    <section id="ecosystems" className="py-24 sm:py-32">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">

          <Reveal>
            <SectionHeading
              eyebrow="SUPPORTED ECOSYSTEMS"
              title="Start with the manifests you already use."
              description="DepGuard currently supports two widely used dependency manifest formats, with a clear foundation for future ecosystem support."
            />
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {ecosystems.map((ecosystem, index) => {
              const Icon = ecosystem.icon;

              return (
                <Reveal key={ecosystem.name} delay={index * 0.15}>
                  <article className="h-full rounded-xl border border-border bg-surface p-6 transition-colors duration-200 hover:bg-surface-secondary/50">
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-lg ${ecosystem.background} ${ecosystem.color}`}
                      >
                        <Icon size={22} strokeWidth={1.8} />
                      </span>

                      <Badge variant="success">
                        <CheckCircle2 size={12} className="mr-1" />
                        Supported
                      </Badge>
                    </div>

                    <h3 className="mt-6 text-lg font-semibold text-foreground">
                      {ecosystem.name}
                    </h3>

                    <div className="mt-3 inline-flex rounded-md border border-border bg-background px-3 py-1.5">
                      <code className="font-mono text-xs text-foreground">
                        {ecosystem.file}
                      </code>
                    </div>

                    <p className="mt-4 text-sm leading-7 text-muted">
                      {ecosystem.description}
                    </p>

                    <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                      <span className="text-xs font-medium text-muted">
                        {ecosystem.language}
                      </span>

                      <ArrowRight size={15} className="text-muted" />
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>

        <Reveal delay={0.2}>
          <p className="mt-8 text-xs leading-6 text-muted">
            Note: Manifest-based scanning analyzes declared dependency
            specifications. Exact installed versions and complete dependency
            resolution require additional lockfile support.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
