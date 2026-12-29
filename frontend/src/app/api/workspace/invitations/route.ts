import { auth, clerkClient } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";

const backendBaseUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";

async function backendCall(path: string, token: string, workspaceId: string | null, method: string, body?: unknown) {
  const base = new URL(backendBaseUrl);
  const target = new URL(
    `${path}${base.pathname.endsWith("/") ? "" : "/"}`,
    `${base.origin}${base.pathname.replace(/\/$/, "")}/`,
  );
  const response = await fetch(target, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(workspaceId ? { "X-Workspace-ID": workspaceId } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  return { response, result };
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session.userId) return Response.json({ detail: "Sign in to continue." }, { status: 401 });

  let email: string;
  try {
    const body = await request.json();
    email = String(body?.email ?? "").trim().toLowerCase();
  } catch {
    return Response.json({ detail: "Enter a valid email address." }, { status: 400 });
  }
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ detail: "Enter a valid email address." }, { status: 422 });
  }

  const token = await session.getToken();
  if (!token) return Response.json({ detail: "No active DepGuard session." }, { status: 401 });

  try {
    const cookieWorkspaceId = request.cookies.get("depguard_active_workspace")?.value;
    const identity = await backendCall(
      "auth/me",
      token,
      cookieWorkspaceId && /^\d+$/.test(cookieWorkspaceId) ? cookieWorkspaceId : null,
      "GET",
    );
    if (!identity.response.ok) return Response.json(identity.result, { status: identity.response.status });
    const workspaces = Array.isArray(identity.result.workspaces) ? identity.result.workspaces : [];
    const activeWorkspaceId =
      identity.result.active_workspace_id ?? (workspaces.length === 1 ? workspaces[0].workspace_id : null);
    if (typeof activeWorkspaceId !== "number" || !Number.isSafeInteger(activeWorkspaceId) || activeWorkspaceId <= 0) {
      return Response.json({ detail: "Select a workspace before inviting a member." }, { status: 409 });
    }
    const workspaceId = String(activeWorkspaceId);

    const authorization = await backendCall("auth/invitations/authorize", token, workspaceId, "GET");
    if (!authorization.response.ok) {
      return Response.json(authorization.result, { status: authorization.response.status });
    }

    const clerk = await clerkClient();
    const existingUsers = await clerk.users.getUserList({ emailAddress: [email], limit: 10 });
    const matchingUser = existingUsers.data.find((user) =>
      user.emailAddresses.some((item) => item.emailAddress.toLowerCase() === email),
    );

    if (matchingUser) {
      const verifiedEmail = matchingUser.emailAddresses.some(
        (item) => item.emailAddress.toLowerCase() === email && item.verification?.status === "verified",
      );
      if (!verifiedEmail) {
        return Response.json({ detail: "That DepGuard account must verify this email address before it can be added." }, { status: 409 });
      }
      const added = await backendCall("auth/members", token, workspaceId, "POST", {
        clerk_user_id: matchingUser.id,
        email,
      });
      if (!added.response.ok) {
        return Response.json(added.result, { status: added.response.status });
      }
      return Response.json({ kind: "MEMBER_ADDED", member: added.result }, { status: 201 });
    }

    const created = await backendCall("auth/invitations", token, workspaceId, "POST", { email });
    if (!created.response.ok) {
      return Response.json(created.result, { status: created.response.status });
    }

    const invitationId = Number(created.result.id);
    let clerkInvitationId: string | null = null;
    try {
      const invitation = await clerk.invitations.createInvitation({
        emailAddress: email,
        expiresInDays: 30,
        publicMetadata: { depguard_invitation_id: invitationId },
      });
      clerkInvitationId = invitation.id;
      const linked = await backendCall(
        `auth/invitations/${invitationId}/clerk`,
        token,
        workspaceId,
        "PATCH",
        { clerk_invitation_id: invitation.id },
      );
      if (!linked.response.ok) {
        await clerk.invitations.revokeInvitation(invitation.id).catch(() => undefined);
        throw new Error("The invitation could not be saved. Please try again.");
      }
    } catch (error) {
      if (clerkInvitationId) await clerk.invitations.revokeInvitation(clerkInvitationId).catch(() => undefined);
      await backendCall(`auth/invitations/${invitationId}/failed`, token, workspaceId, "POST").catch(() => undefined);
      throw error;
    }

    return Response.json({
      kind: "INVITATION_SENT",
      invitation: { id: invitationId, email, status: "PENDING", expires_at: created.result.expires_at },
    }, { status: 201 });
  } catch (error) {
    console.error("Workspace invitation failed", error);
    return Response.json({ detail: "The invitation could not be sent. Check the Clerk setup and try again." }, { status: 502 });
  }
}
