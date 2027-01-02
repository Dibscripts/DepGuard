import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { clerkClient } from "@clerk/nextjs/server";
import { loadWorkspaceIdentity } from "@/lib/server-identity";
import type { ServerWorkspace } from "@/lib/server-identity";
import { WorkspaceSelector } from "@/components/workspace/workspace-selector";

export const instant = false;

async function acceptClerkWorkspaceInvitation(): Promise<string | null> {
  const session = await auth();
  if (!session.userId) return null;

  try {
    const clerk = await clerkClient();
    const clerkUser = await clerk.users.getUser(session.userId);
    const invitationId = clerkUser.publicMetadata.depguard_invitation_id;
    if (typeof invitationId !== "number" || !Number.isSafeInteger(invitationId) || invitationId <= 0) return null;

    const token = await session.getToken();
    if (!token) return null;
    const backendUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";
    const response = await fetch(`${backendUrl.replace(/\/$/, "")}/auth/invitations/accept`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ invitation_id: invitationId }),
      cache: "no-store",
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      return typeof result.detail === "string" ? result.detail : "The workspace invitation could not be accepted.";
    }
    return null;
  } catch (error) {
    console.error("Workspace invitation acceptance failed", error);
    return "Workspace invitation acceptance is temporarily unavailable. Try again shortly.";
  }
}

async function loadAdminWorkspaceOptions(): Promise<ServerWorkspace[] | null> {
  const session = await auth();
  const token = await session.getToken();
  if (!token) return null;

  const backendUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";
  try {
    const base = new URL(backendUrl);
    const apiBase = `${base.origin}${base.pathname.replace(/\/$/, "")}/`;
    const response = await fetch(new URL("auth/admin/workspaces", apiBase), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return null;

    const records = await response.json();
    if (!Array.isArray(records)) return null;
    return records
      .filter((item: { can_access?: boolean; can_delete?: boolean }) =>
        item.can_access === true || (item.can_access === undefined && item.can_delete === true),
      )
      .map((item: { workspace_id: number; workspace_name: string }) => ({
        workspace_id: item.workspace_id,
        workspace_name: item.workspace_name,
        role: "ADMIN" as const,
      }));
  } catch {
    return null;
  }
}

export default async function WorkspaceEntryPage() {
  await auth.protect();
  const invitationError = await acceptClerkWorkspaceInvitation();
  const result = await loadWorkspaceIdentity();
  const adminWorkspaces = await loadAdminWorkspaceOptions();

  if (adminWorkspaces?.length) {
    const activeAdminWorkspace = result.kind === "READY"
      ? adminWorkspaces.find((workspace) => workspace.workspace_id === result.identity.active_workspace_id)
      : undefined;
    if (activeAdminWorkspace) redirect("/admin");
    return <WorkspaceSelector workspaces={adminWorkspaces} activeWorkspaceId={null} />;
  }

  const activeIdentityWorkspace = result.kind === "READY"
    ? result.identity.workspaces.find((workspace) => workspace.workspace_id === result.identity.active_workspace_id)
    : undefined;
  if (result.kind === "READY" && activeIdentityWorkspace && result.identity.role === activeIdentityWorkspace.role) {
    redirect(result.identity.role === "ADMIN" ? "/admin" : "/dashboard");
  }
  if (result.kind === "READY") {
    return (
      <WorkspaceSelector
        workspaces={result.identity.workspaces}
        activeWorkspaceId={result.identity.active_workspace_id}
      />
    );
  }

  const title = result.kind === "NO_ACCESS" ? "Workspace access needed" : "Workspace is unavailable";
  const description = result.kind === "NO_ACCESS"
    ? invitationError ?? "DepGuard could not find a personal or invited workspace for this account. Try again, or ask an Admin to check the workspace invitation."
    : "DepGuard could not confirm your workspace access. Try again in a moment.";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-lg rounded-2xl border border-border bg-surface p-7 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
        {result.kind === "NO_ACCESS" && !invitationError && (
          <p className="mt-3 text-xs leading-5 text-muted">
            New accounts receive a personal workspace automatically. An invitation adds access to a separate managed workspace.
          </p>
        )}
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/workspace" className="inline-flex justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white">Check access again</Link>
          <Link href="/workspace/new" className="inline-flex justify-center rounded-lg border border-border px-5 py-2.5 text-sm font-semibold text-foreground">Create a personal workspace</Link>
        </div>
      </section>
    </main>
  );
}
