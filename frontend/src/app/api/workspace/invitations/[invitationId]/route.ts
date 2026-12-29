import { auth, clerkClient } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";

const backendBaseUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ invitationId: string }> },
) {
  const session = await auth();
  if (!session.userId) return Response.json({ detail: "Sign in to continue." }, { status: 401 });

  const { invitationId } = await params;
  if (!/^\d+$/.test(invitationId)) {
    return Response.json({ detail: "A valid workspace invitation is required." }, { status: 400 });
  }
  const token = await session.getToken();
  if (!token) return Response.json({ detail: "No active DepGuard session." }, { status: 401 });

  try {
    const backendUrl = new URL(backendBaseUrl);
    const identityUrl = new URL(
      "auth/me",
      `${backendUrl.origin}${backendUrl.pathname.replace(/\/$/, "")}/`,
    );
    const cookieWorkspaceId = request.cookies.get("depguard_active_workspace")?.value;
    const identityHeaders = new Headers({ Authorization: `Bearer ${token}`, Accept: "application/json" });
    if (cookieWorkspaceId && /^\d+$/.test(cookieWorkspaceId)) {
      identityHeaders.set("X-Workspace-ID", cookieWorkspaceId);
    }
    const identityResponse = await fetch(identityUrl, { headers: identityHeaders, cache: "no-store" });
    const identity = await identityResponse.json().catch(() => ({}));
    if (!identityResponse.ok) return Response.json(identity, { status: identityResponse.status });
    const workspaces = Array.isArray(identity.workspaces) ? identity.workspaces : [];
    const activeWorkspaceId =
      identity.active_workspace_id ?? (workspaces.length === 1 ? workspaces[0].workspace_id : null);
    if (typeof activeWorkspaceId !== "number" || !Number.isSafeInteger(activeWorkspaceId) || activeWorkspaceId <= 0) {
      return Response.json({ detail: "Select a workspace before revoking an invitation." }, { status: 409 });
    }

    const target = new URL(
      `auth/invitations/${invitationId}`,
      `${backendUrl.origin}${backendUrl.pathname.replace(/\/$/, "")}/`,
    );
    const revoked = await fetch(target, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "X-Workspace-ID": String(activeWorkspaceId),
      },
      cache: "no-store",
    });
    const result = await revoked.json().catch(() => ({}));
    if (!revoked.ok) return Response.json(result, { status: revoked.status });

    if (result.clerk_invitation_id) {
      await (await clerkClient()).invitations.revokeInvitation(result.clerk_invitation_id).catch(() => undefined);
    }
    return Response.json({ id: Number(invitationId), status: "REVOKED" });
  } catch {
    return Response.json({ detail: "Unable to revoke this invitation right now." }, { status: 503 });
  }
}
