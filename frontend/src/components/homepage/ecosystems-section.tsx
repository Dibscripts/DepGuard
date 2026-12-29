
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
    file: "package.json · package-lock.json",
    description:
      "Analyze runtime, development, optional and peer dependencies using npm manifests and lockfiles.",
    icon: Braces,
    language: "JavaScript",
    color: "text-yellow-700 dark:text-yellow-400",
    background: "bg-yellow-50 dark:bg-yellow-400/10",
  },
  {
    name: "Python",
    file: "requirements.txt · poetry.lock · Pipfile.lock · uv.lock",
    description:
      "Analyze Python package requirements and resolved dependencies using supported Python manifests and lockfiles.",
    icon: FileCode2,
    language: "Python",
    color: "text-blue-700 dark:text-blue-400",
    background: "bg-blue-50 dark:bg-blue-400/10",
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
              description="DepGuard supports npm and Python dependency manifests and lockfiles, with a clear foundation for future ecosystem support."
            />
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {ecosystems.map((ecosystem, index) => {
              const Icon = ecosystem.icon;

              return (
                <Reveal key={ecosystem.name} delay={index * 0.15}>
                  <article className="group h-full rounded-xl border border-border bg-surface p-6 transition-all duration-300 ease-out hover:border-primary/40 hover:bg-surface-secondary/50 hover:shadow-md">
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-11 w-11 items-center justify-center rounded-lg border border-transparent ${ecosystem.background} ${ecosystem.color} transition-all duration-300 group-hover:scale-105 group-hover:border-current/20`}
                      >
                        <Icon
                          size={22}
                          strokeWidth={1.8}
                          className="transition-transform duration-300 group-hover:scale-110"
                        />
                      </span>

                      <Badge variant="success">
                        <CheckCircle2 size={12} className="mr-1" />
                        Supported
                      </Badge>
                    </div>

                    <h3 className="mt-6 text-lg font-semibold text-foreground transition-colors duration-300 group-hover:text-primary">
                      {ecosystem.name}
                    </h3>

                    <div className="mt-3 inline-flex max-w-full rounded-md border border-border bg-background px-3 py-1.5">
                      <code className="break-words font-mono text-xs leading-5 text-foreground">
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

                      <ArrowRight
                        size={15}
                        className="text-muted transition-all duration-300 group-hover:translate-x-1 group-hover:text-primary"
                      />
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
            specifications. Lockfiles provide resolved package versions
            where available. Results depend on the information contained
            in the selected files.
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
