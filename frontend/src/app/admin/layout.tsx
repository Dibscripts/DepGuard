import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { loadWorkspaceIdentity } from "@/lib/server-identity";

export const instant = false;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await auth.protect();
  const result = await loadWorkspaceIdentity();
  if (result.kind !== "READY") redirect("/workspace");
  if (result.identity.role === "MEMBER") redirect("/dashboard");
  const activeWorkspace = result.identity.workspaces.find(
    (workspace) => workspace.workspace_id === result.identity.active_workspace_id,
  );
  if (!activeWorkspace || result.identity.role !== "ADMIN" || activeWorkspace.role !== "ADMIN") {
    redirect("/workspace");
  }
  return <AdminShell identity={result.identity}>{children}</AdminShell>;
}
