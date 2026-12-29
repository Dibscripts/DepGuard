import { auth } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

const backendBaseUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session.userId) return Response.json({ detail: "Sign in to continue." }, { status: 401 });

  let name: string;
  let description: string | null;
  try {
    const body = await request.json();
    name = String(body?.name ?? "").trim();
    description = typeof body?.description === "string" ? body.description.trim() || null : null;
  } catch {
    return Response.json({ detail: "Enter a workspace name." }, { status: 400 });
  }
  if (!name || name.length > 100) {
    return Response.json({ detail: "Workspace name must be between 1 and 100 characters." }, { status: 422 });
  }
  if (description && description.length > 4000) {
    return Response.json({ detail: "Workspace description must be 4,000 characters or fewer." }, { status: 422 });
  }

  const token = await session.getToken();
  if (!token) return Response.json({ detail: "No active DepGuard session." }, { status: 401 });

  try {
    const backendUrl = new URL(backendBaseUrl);
    const target = new URL(
      "auth/workspaces",
      `${backendUrl.origin}${backendUrl.pathname.replace(/\/$/, "")}/`,
    );
    const created = await fetch(target, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, description }),
      cache: "no-store",
    });
    const result = await created.json().catch(() => null);
    if (!created.ok) {
      const detail =
        result && typeof result.detail === "string"
          ? result.detail
          : `Workspace service returned HTTP ${created.status}. Check that the backend is running and retry.`;
      return Response.json({ detail }, { status: created.status });
    }
    if (!result || typeof result !== "object") {
      return Response.json(
        { detail: "The workspace service returned an unreadable response. Retry in a moment." },
        { status: 502 },
      );
    }
    if (!Number.isSafeInteger(result.workspace_id) || result.workspace_id <= 0 || !["ADMIN", "MEMBER"].includes(result.role)) {
      return Response.json({ detail: "The new workspace could not be activated." }, { status: 502 });
    }

    const cookieStore = await cookies();
    cookieStore.set("depguard_active_workspace", String(result.workspace_id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return Response.json({ workspace: result }, { status: 201 });
  } catch {
    return Response.json({ detail: "Workspace creation is temporarily unavailable. Try again shortly." }, { status: 503 });
  }
}
