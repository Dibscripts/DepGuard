import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

const backendBaseUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session.userId) return Response.json({ detail: "Sign in to continue." }, { status: 401 });

  let workspaceId: number;
  try {
    workspaceId = Number((await request.json())?.workspace_id);
  } catch {
    return Response.json({ detail: "Choose a workspace to manage." }, { status: 400 });
  }
  if (!Number.isSafeInteger(workspaceId) || workspaceId <= 0) {
    return Response.json({ detail: "Choose a valid workspace to manage." }, { status: 400 });
  }

  const token = await session.getToken();
  if (!token) return Response.json({ detail: "No active DepGuard session." }, { status: 401 });

  try {
    const backendUrl = new URL(backendBaseUrl);
    const target = new URL(
      "auth/admin/workspaces",
      `${backendUrl.origin}${backendUrl.pathname.replace(/\/$/, "")}/`,
    );
    const response = await fetch(target, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return Response.json({ detail: "Admin workspace access could not be verified." }, { status: response.status });
    const workspaces = await response.json();
    const workspace = Array.isArray(workspaces)
      ? workspaces.find((item: { workspace_id?: number; can_access?: boolean; can_delete?: boolean }) => item.workspace_id === workspaceId && (item.can_access === true || (item.can_access === undefined && item.can_delete === true)))
      : null;
    if (!workspace) return Response.json({ detail: "You cannot manage that workspace." }, { status: 403 });

    const cookieStore = await cookies();
    cookieStore.set("depguard_active_workspace", String(workspaceId), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return Response.json({ workspace });
  } catch {
    return Response.json({ detail: "Workspace management is temporarily unavailable." }, { status: 503 });
  }
}
