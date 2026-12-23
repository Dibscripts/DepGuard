
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { Container } from "@/components/layout/container";
import { Reveal } from "@/components/ui/reveal";

export function FinalCTA() {
  return (
    <section className="pb-24 sm:pb-32">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-secondary px-6 py-16 text-center sm:px-12 sm:py-20">
            <div className="relative z-10 mx-auto max-w-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
                <ShieldCheck size={25} strokeWidth={1.8} />
              </div>

              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Ready to get started?
              </p>

              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                Get a clearer view of your dependencies.
              </h2>

              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-muted sm:text-base">
                Start with a dependency manifest and discover what
                your project depends on, where risks may exist and
                what deserves your attention.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                >
                  Start Scanning
                  <ArrowRight size={17} />
                </Link>

                <Link
                  href="#features"
                  className="inline-flex h-12 items-center justify-center rounded-lg border border-border bg-surface px-6 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary"
                >
                  Explore Features
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
