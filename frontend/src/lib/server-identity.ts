import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

export interface ServerWorkspace {
  workspace_id: number;
  workspace_name: string;
  role: "ADMIN" | "MEMBER";
}

export interface ServerIdentity {
  user_id: number;
  clerk_user_id: string;
  workspace_id: number | null;
  active_workspace_id: number | null;
  active_workspace_name?: string | null;
  active_workspace_is_owner?: boolean;
  role: "ADMIN" | "MEMBER" | null;
  workspaces: ServerWorkspace[];
}

export type WorkspaceIdentityResult =
  | { kind: "SIGNED_OUT" }
  | { kind: "NO_ACCESS" }
  | { kind: "UNAVAILABLE" }
  | { kind: "READY"; identity: ServerIdentity };

export async function loadWorkspaceIdentity(): Promise<WorkspaceIdentityResult> {
  const session = await auth();
  if (!session.userId) return { kind: "SIGNED_OUT" };

  const token = await session.getToken();
  if (!token) return { kind: "UNAVAILABLE" };

  const workspaceId = (await cookies()).get("depguard_active_workspace")?.value;
  const backendUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";
  try {
    const headers = new Headers({
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    });
    if (workspaceId && /^\d+$/.test(workspaceId)) {
      headers.set("X-Workspace-ID", workspaceId);
    }
    const response = await fetch(`${backendUrl.replace(/\/$/, "")}/auth/me`, {
      headers,
      cache: "no-store",
    });
    if (response.status === 401 || response.status === 403) return { kind: "NO_ACCESS" };
    if (!response.ok) return { kind: "UNAVAILABLE" };
    const identity = (await response.json()) as ServerIdentity;
    if (!identity.workspaces?.length) return { kind: "NO_ACCESS" };
    return { kind: "READY", identity };
  } catch {
    return { kind: "UNAVAILABLE" };
  }
}
