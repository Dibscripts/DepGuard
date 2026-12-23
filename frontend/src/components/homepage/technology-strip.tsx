
import { Container } from "@/components/layout/container";

const technologies = [
  {
    name: "npm",
    description: "JavaScript packages",
  },
  {
    name: "PyPI",
    description: "Python packages",
  },
  {
    name: "OSV",
    description: "Vulnerability database",
  },
  {
    name: "SPDX",
    description: "License identifiers",
  },
];

export function TechnologyStrip() {
  return (
    <section className="border-y border-border bg-surface/60 py-9">
      <Container>
        <div className="flex flex-col items-center gap-7">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            Built around established ecosystems and standards
          </p>

          <div className="grid w-full grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-4 sm:gap-4">
            {technologies.map((technology) => (
              <div
                key={technology.name}
                className="flex flex-col items-center gap-1.5 text-center"
              >
                <span className="font-mono text-xl font-semibold tracking-tight text-foreground">
                  {technology.name}
                </span>

                <span className="text-xs text-muted">
                  {technology.description}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
