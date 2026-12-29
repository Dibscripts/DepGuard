import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

const backendBaseUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";
const activeWorkspaceCookie = "depguard_active_workspace";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session.userId) {
    return Response.json({ detail: "Sign in to continue." }, { status: 401 });
  }

  let workspaceId: number;
  try {
    const body = await request.json();
    workspaceId = Number(body?.workspace_id);
  } catch {
    return Response.json({ detail: "A valid workspace is required." }, { status: 400 });
  }
  if (!Number.isSafeInteger(workspaceId) || workspaceId <= 0) {
    return Response.json({ detail: "A valid workspace is required." }, { status: 400 });
  }

  const token = await session.getToken();
  if (!token) {
    return Response.json({ detail: "No active DepGuard session." }, { status: 401 });
  }

  try {
    const backendUrl = new URL(backendBaseUrl);
    const identityUrl = new URL(
      "auth/me",
      `${backendUrl.origin}${backendUrl.pathname.replace(/\/$/, "")}/`,
    );
    const response = await fetch(identityUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "X-Workspace-ID": String(workspaceId),
      },
      cache: "no-store",
    });
    if (!response.ok) {
      return Response.json({ detail: "You do not have access to that workspace." }, { status: 403 });
    }

    const identity = await response.json();
    const workspace = identity.workspaces?.find(
      (item: { workspace_id: number }) => item.workspace_id === workspaceId,
    );
    if (!workspace || identity.active_workspace_id !== workspaceId) {
      return Response.json({ detail: "You do not have access to that workspace." }, { status: 403 });
    }

    const cookieStore = await cookies();
    cookieStore.set(activeWorkspaceCookie, String(workspaceId), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return Response.json({ workspace });
  } catch {
    return Response.json({ detail: "Workspace access is temporarily unavailable." }, { status: 503 });
  }
}
