"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Building2, LoaderCircle, Plus } from "lucide-react";
import { createWorkspace } from "@/lib/api";

export function WorkspaceCreateForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Enter a workspace name.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const workspace = await createWorkspace(cleanName, description);
      router.replace(workspace.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to create workspace.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-xl rounded-2xl border border-border bg-surface p-7 shadow-sm sm:p-8">
        <Link href="/workspace" className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground"><ArrowLeft size={16} /> Back to workspaces</Link>
        <div className="mt-7 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Building2 size={21} /></span>
          <div><p className="text-sm font-medium text-primary">Workspace setup</p><h1 className="mt-1 text-2xl font-semibold text-foreground">Create a workspace</h1></div>
        </div>
        <p className="mt-4 text-sm leading-6 text-muted">This creates another workspace owned by your account. Its projects, scans, settings, and team stay separate from your other workspaces.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-foreground">Workspace name</span>
            <input autoFocus required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="For example, Acme Security" className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-foreground">Description <span className="font-normal text-muted">(optional)</span></span>
            <textarea maxLength={4000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What will this workspace monitor?" className="w-full resize-y rounded-lg border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary" />
          </label>
          {error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2.5 text-sm text-danger">{error}</p>}
          <button type="submit" disabled={saving || !name.trim()} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Plus size={17} />}
            {saving ? "Creating workspace…" : "Create workspace"}
          </button>
        </form>
      </section>
    </main>
  );
}
