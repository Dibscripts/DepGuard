
import Link from "next/link";
import { ShieldCheck, Sparkles } from "lucide-react";

import { Container } from "@/components/layout/container";
import { Reveal } from "@/components/ui/reveal";
import { ScanStartLink } from "@/components/homepage/scan-start-link";

export function FinalCTA() {
  return (
    <section className="pb-20 sm:pb-28">
      <Container>
        <Reveal>
          <div className="group relative isolate overflow-hidden rounded-2xl border border-border bg-surface-secondary px-6 py-16 text-center transition-all duration-300 hover:border-primary/30 hover:shadow-xl sm:px-12 sm:py-20">

            {/* Background decoration */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-28 -z-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl transition-opacity duration-500 group-hover:opacity-80"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 -left-20 -z-10 h-64 w-64 rounded-full bg-primary/10 blur-3xl"
            />

            <div className="relative z-10 mx-auto max-w-2xl">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                <ShieldCheck size={27} strokeWidth={1.8} />
              </div>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5">
                <Sparkles size={13} className="text-primary" />

                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
                  Ready to get started?
                </span>
              </div>

              <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                Get a clearer view of your dependencies.
              </h2>

              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-muted sm:text-base">
                Start with a dependency manifest or public GitHub repository
                and discover what your project depends on, where risks may
                exist and what deserves your attention.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <ScanStartLink className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-md active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface" />

                <Link
                  href="#features"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-6 text-sm font-semibold text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-surface-secondary active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  Explore Features
                </Link>
              </div>

              <p className="mt-6 text-xs text-muted">
                Understand your dependencies. Make more informed decisions.
              </p>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
