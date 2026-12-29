
"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/homepage/section-heading";
import { Reveal } from "@/components/ui/reveal";

const faqs = [
  {
    question: "What dependency files does DepGuard support?",
    answer:
      "DepGuard supports package.json, package-lock.json, requirements.txt, poetry.lock, Pipfile.lock and uv.lock for supported JavaScript and Python dependency analysis.",
  },
  {
    question: "How does DepGuard detect vulnerabilities?",
    answer:
      "DepGuard queries the Open Source Vulnerabilities (OSV) API to identify publicly documented security advisories associated with supported packages and versions.",
  },
  {
    question: "Can DepGuard identify outdated dependencies?",
    answer:
      "Yes. DepGuard checks available package versions using package registry information and identifies dependencies that may have newer releases.",
  },
  {
    question: "Does DepGuard analyze software licenses?",
    answer:
      "Yes. DepGuard collects available license metadata and identifies license information using SPDX identifiers where possible. Unknown or ambiguous licenses may require manual review.",
  },
  {
    question: "Can I scan a GitHub repository?",
    answer:
      "Yes. DepGuard supports scanning public GitHub repositories by URL and discovering supported dependency manifests and lockfiles in the repository root.",
  },
  {
    question: "Does DepGuard provide legal license advice?",
    answer:
      "No. DepGuard provides license information to support developer awareness. Determining legal obligations and license compatibility requires appropriate human review.",
  },
  {
    question: "Does no vulnerability found mean my project is completely safe?",
    answer:
      "No. It means no matching advisory was identified from the available vulnerability data for the analyzed dependency information. It does not guarantee that a package or project is free from security issues.",
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:items-start lg:gap-20">
          <Reveal>
            <div className="lg:sticky lg:top-28">
              <SectionHeading
                eyebrow="FAQ"
                title="Questions, answered."
                description="Everything you need to know about dependency scanning, vulnerability detection and license analysis with DepGuard."
              />

              <p className="mt-8 text-sm leading-7 text-muted">
                Have another question? Explore the project documentation for
                more details about its capabilities and limitations.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.15}>
            <div className="space-y-3">
              {faqs.map((faq, index) => {
                const isOpen = openIndex === index;
                const answerId = `faq-answer-${index}`;

                return (
                  <article
                    key={faq.question}
                    className={`rounded-xl border bg-surface transition-all duration-300 ${
                      isOpen
                        ? "border-primary/30 shadow-sm"
                        : "border-border hover:border-primary/20"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenIndex(isOpen ? null : index)
                      }
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      className="flex w-full items-center justify-between gap-5 rounded-xl px-5 py-5 text-left transition-colors duration-200 hover:bg-surface-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset sm:px-6"
                    >
                      <span className="flex items-start gap-3">
                        <span className="mt-0.5 font-mono text-xs font-semibold text-primary">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className="text-sm font-semibold leading-6 text-foreground sm:text-base">
                          {faq.question}
                        </span>
                      </span>

                      <ChevronDown
                        size={19}
                        className={`shrink-0 text-muted transition-transform duration-300 ${
                          isOpen ? "rotate-180 text-primary" : ""
                        }`}
                      />
                    </button>

                    <div
                      id={answerId}
                      role="region"
                      aria-label={faq.question}
                      className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
                        isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 pb-5 pl-12 text-sm leading-7 text-muted sm:px-6 sm:pb-6 sm:pl-14">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
