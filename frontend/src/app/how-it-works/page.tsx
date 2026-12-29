import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDown,
  BadgeCheck,
  Box,
  CheckCircle2,
  CircleAlert,
  FileCode2,
  GitBranch,
  FolderKanban,
  LockKeyhole,
  ScanSearch,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Header } from "@/components/navigation/header";
import { Footer } from "@/components/navigation/footer";
import { Container } from "@/components/layout/container";
import { ScanStartLink } from "@/components/homepage/scan-start-link";

export const metadata: Metadata = {
  title: "How DepGuard works",
  description:
    "A practical guide to scanning dependency files, understanding findings, and revisiting your results in DepGuard.",
};

const files = [
  { ecosystem: "npm", names: ["package.json", "package-lock.json"] },
  { ecosystem: "Python", names: ["requirements.txt", "poetry.lock", "Pipfile.lock", "uv.lock"] },
];

const steps = [
  {
    number: "01",
    title: "Open your workspace",
    description:
      "Create an account or sign in, then open your DepGuard workspace. Your personal workspace is ready for your own projects and scans. An invitation is only needed when you want to join someone else’s workspace.",
    icon: LockKeyhole,
    note: "Your projects and scans are scoped to the workspace you select.",
  },
  {
    number: "02",
    title: "Choose what to scan",
    description:
      "Open New Scan. Upload one supported dependency file, or enter a public GitHub repository URL. GitHub scanning looks for supported files at the repository root.",
    icon: ScanSearch,
    note: "Private GitHub repositories are not covered by this guide’s current flow.",
  },
  {
    number: "03",
    title: "Keep related scans in a project",
    description:
      "Project selection is optional. Choose one when you want scans, inventory, and history grouped together; leave it blank for a standalone scan.",
    icon: FolderKanban,
    note: "A project dashboard summarizes its latest completed scan.",
  },
  {
    number: "04",
    title: "Review the results",
    description:
      "Open the completed scan to inspect dependencies, advisory IDs, severity, affected versions, available fixed versions, license information, and update status where data is available.",
    icon: ShieldCheck,
    note: "Use the suggested fixed version as a starting point and verify it against your project’s compatibility needs.",
  },
  {
    number: "05",
    title: "Return to the scan later",
    description:
      "Find saved scans in Scan History. For a project scan, open the project to see its latest inventory and scan history. Start another scan when you want a fresh snapshot.",
    icon: BadgeCheck,
    note: "Older scans remain historical snapshots; they are not merged into the project’s latest inventory.",
  },
];

function PreviewPanel() {
  return (
    <div aria-label="Illustrative DepGuard scan screen" className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl shadow-foreground/5">
      <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-white"><ShieldCheck size={16} /></span>DepGuard <span className="font-normal text-muted">/ New Scan</span></div>
        <span className="rounded-full bg-surface-secondary px-2.5 py-1 text-[11px] font-medium text-muted">Illustration</span>
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground"><GitBranch size={17} className="text-primary" />Scan a repository</p>
          <p className="mt-1 text-xs text-muted">Public GitHub repository URL</p>
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-xs text-muted"><GitBranch size={15} /> github.com/owner/project</div>
          <div className="mt-3 flex h-9 items-center justify-center gap-2 rounded-lg bg-primary text-xs font-semibold text-white"><ScanSearch size={14} /> Scan repository</div>
        </div>
        <div className="rounded-xl border border-border bg-background p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground"><Upload size={17} className="text-primary" />Upload a dependency file</p>
          <p className="mt-1 text-xs text-muted">Select one supported manifest or lockfile</p>
          <div className="mt-4 flex min-h-[78px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-primary/35 bg-primary/[0.03] text-center"><FileCode2 size={19} className="text-primary" /><span className="text-xs font-medium text-foreground">Drop a file or browse</span><span className="text-[10px] text-muted">npm and Python files</span></div>
        </div>
      </div>
      <div className="border-t border-border bg-surface-secondary/50 px-4 py-3 sm:px-5"><p className="flex items-center gap-2 text-xs text-muted"><FolderKanban size={15} className="text-primary" />Project (optional): choose a project to keep its scan history together.</p></div>
    </div>
  );
}

function ResultsPreview() {
  return (
    <div aria-label="Illustrative dependency finding" className="rounded-2xl border border-border bg-surface p-4 shadow-lg shadow-foreground/5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div><p className="text-xs text-muted">Scan result · package-lock.json</p><h3 className="mt-1 text-base font-semibold text-foreground">Review each dependency</h3></div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning"><CircleAlert size={13} />Finding to review</span>
      </div>
      <div className="mt-4 rounded-xl border border-border bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Box size={16} className="text-primary" /><span className="font-mono text-sm font-semibold text-foreground">example-package</span></div><span className="rounded-md bg-danger/10 px-2 py-1 text-[11px] font-semibold text-danger">High severity</span></div>
        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3"><div><p className="text-muted">Installed version</p><p className="mt-1 font-mono text-foreground">1.4.2</p></div><div><p className="text-muted">Affected versions</p><p className="mt-1 font-mono text-foreground">&lt; 1.4.5</p></div><div><p className="text-muted">Fixed version</p><p className="mt-1 font-mono font-semibold text-success">1.4.5</p></div></div>
      </div>
      <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-success" />Example only. Actual advisory details and fixed versions depend on the available vulnerability data.</p>
    </div>
  );
}

export default function HowItWorksPage() {
  return (
    <>
      <Header />
      <main>
        <section className="border-b border-border bg-surface/50 py-16 sm:py-20">
          <Container>
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">DEPGUARD GUIDE</p>
              <h1 className="mt-4 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">From your first scan to useful next steps.</h1>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">Follow this walkthrough to scan dependencies, understand what the results mean, and find them again later.</p>
              <ScanStartLink className="mt-7 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover" />
            </div>
            <div className="mx-auto mt-12 max-w-5xl"><PreviewPanel /></div>
          </Container>
        </section>

        <section className="py-16 sm:py-20">
          <Container>
            <div className="mx-auto max-w-2xl text-center"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">THE WORKFLOW</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">Five steps to understand a scan</h2><p className="mt-3 text-sm leading-6 text-muted">You can scan without creating a project. Projects are there when you want related work kept together.</p></div>
            <ol className="mx-auto mt-10 max-w-3xl space-y-4">
              {steps.map((step, index) => {
                const Icon = step.icon;
                return <li key={step.number} className="relative grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-[52px_1fr] sm:gap-5 sm:p-6"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon size={20} /></div><div><div className="flex flex-wrap items-center gap-3"><span className="font-mono text-xs font-semibold tracking-wider text-primary">STEP {step.number}</span><h3 className="text-lg font-semibold text-foreground">{step.title}</h3></div><p className="mt-2 text-sm leading-7 text-muted">{step.description}</p><p className="mt-3 rounded-lg bg-surface-secondary px-3 py-2 text-xs leading-5 text-muted">{step.note}</p>{index < steps.length - 1 && <ArrowDown aria-hidden="true" size={16} className="absolute -bottom-5 left-9 z-10 hidden text-primary/60 sm:block" />}</div></li>;
              })}
            </ol>
          </Container>
        </section>

        <section className="border-y border-border bg-surface/50 py-16 sm:py-20">
          <Container>
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">SUPPORTED INPUTS</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">Use a dependency file you already have.</h2><p className="mt-4 text-sm leading-7 text-muted">Upload one of these files from your project, or scan a public GitHub repository that has supported dependency files at its root.</p><p className="mt-4 text-xs leading-5 text-muted">A manifest describes declared dependency specifications. Lockfiles provide resolved package versions where available. The information in the file affects what DepGuard can report.</p></div>
              <div className="grid gap-4 sm:grid-cols-2">
                {files.map((group) => <article key={group.ecosystem} className="rounded-2xl border border-border bg-surface p-5"><div className="flex items-center gap-2 text-sm font-semibold text-foreground"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileCode2 size={16} /></span>{group.ecosystem}</div><ul className="mt-4 space-y-2">{group.names.map((name) => <li key={name} className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground">{name}</li>)}</ul></article>)}
              </div>
            </div>
          </Container>
        </section>

        <section className="py-16 sm:py-20">
          <Container>
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <ResultsPreview />
              <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">READ RESULTS CAREFULLY</p><h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">A finding is a prompt to investigate.</h2><div className="mt-5 space-y-4 text-sm leading-7 text-muted"><p>Open a dependency to review its advisory, affected version range, references, and a fixed version when the advisory provides one. Severity helps prioritize review; it doesn’t replace your project’s own risk assessment.</p><p>License data can be missing or unclear, and update checks can be skipped or fail. A skipped or failed check is not the same as a safe or up-to-date result.</p><p>No matching vulnerability found means the available data did not identify an advisory for the analyzed dependency information. It is not a guarantee that the package or project is secure.</p></div></div>
            </div>
          </Container>
        </section>

        <section className="border-t border-border bg-surface py-14">
          <Container>
            <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center"><div><h2 className="text-2xl font-semibold tracking-tight text-foreground">Ready to check your dependencies?</h2><p className="mt-2 text-sm text-muted">Start with a supported file or a public repository.</p></div><div className="flex flex-wrap gap-3"><ScanStartLink className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover" /><Link href="/#faq" className="inline-flex h-11 items-center rounded-lg border border-border px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary">Read the FAQ</Link></div></div>
          </Container>
        </section>
      </main>
      <Footer />
    </>
  );
}
