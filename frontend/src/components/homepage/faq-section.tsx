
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
      "DepGuard currently supports package.json for JavaScript and Node.js projects and requirements.txt for Python projects.",
  },
  {
    question: "How does DepGuard detect vulnerabilities?",
    answer:
      "DepGuard uses the OSV API to query publicly documented vulnerabilities associated with supported package ecosystems and versions.",
  },
  {
    question: "Does DepGuard identify outdated dependencies?",
    answer:
      "Version analysis is a planned capability. The current implementation focuses on dependency parsing and known vulnerability detection.",
  },
  {
    question: "Does DepGuard provide legal license advice?",
    answer:
      "No. License information can help developers understand package licensing, but identifying legal obligations or compatibility requires appropriate human review.",
  },
  {
    question: "Can I scan an entire GitHub repository?",
    answer:
      "Direct GitHub repository scanning is planned for a future version. The current implementation accepts supported dependency manifest files.",
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-24 sm:py-32">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">

          <Reveal>
            <SectionHeading
              eyebrow="FAQ"
              title="Questions, answered."
              description="A few things developers commonly want to know about dependency scanning with DepGuard."
            />
          </Reveal>

          <Reveal delay={0.15}>
            <div className="divide-y divide-border border-y border-border">
              {faqs.map((faq, index) => {
                const isOpen = openIndex === index;

                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenIndex(isOpen ? null : index)
                      }
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-5 py-5 text-left"
                    >
                      <span className="text-sm font-semibold text-foreground sm:text-base">
                        {faq.question}
                      </span>

                      <ChevronDown
                        size={19}
                        className={`shrink-0 text-muted transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="pb-5 pr-8">
                        <p className="text-sm leading-7 text-muted">
                          {faq.answer}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
