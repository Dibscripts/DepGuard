
import type { ReactNode } from "react";
import { Suspense } from "react";

import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { loadWorkspaceIdentity } from "@/lib/server-identity";
import type { ServerIdentity } from "@/lib/server-identity";

export const instant = false;

function DashboardFallback() {
  return <div className="min-h-screen bg-background" aria-busy="true" />;
}

async function ProtectedDashboard({ children }: { children: ReactNode }) {
  // This layout depends on the signed-in user's request and workspace. Mark it
  // request-time before Clerk performs any time-sensitive session checks.
  await connection();
  await auth.protect();
  const result = await loadWorkspaceIdentity();
  if (result.kind !== "READY") redirect("/workspace");
  const activeWorkspace = result.identity.workspaces.find(
    (workspace) => workspace.workspace_id === result.identity.active_workspace_id,
  );
  if (!activeWorkspace || !result.identity.role || activeWorkspace.role !== result.identity.role) {
    redirect("/workspace");
  }
  const identity: ServerIdentity = result.identity;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Suspense
        fallback={
          <aside className="hidden h-screen w-64 shrink-0 border-r border-border bg-surface md:block" />
        }
      >
        <Sidebar identity={identity} />
      </Suspense>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Suspense
          fallback={
            <header className="h-[72px] shrink-0 border-b border-border bg-background" />
          }
        >
          <Topbar identity={identity} />
        </Suspense>

        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-8 sm:px-8 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardFallback />}>
      <ProtectedDashboard>{children}</ProtectedDashboard>
    </Suspense>
  );
}
