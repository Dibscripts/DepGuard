import { auth } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";

const backendBaseUrl = process.env.BACKEND_API_URL ?? "http://127.0.0.1:8000";

async function forward(request: NextRequest, path: string[]) {
  const session = await auth();
  if (!session.userId) {
    return Response.json({ detail: "Sign in to continue." }, { status: 401 });
  }

  const token = await session.getToken();
  if (!token) {
    return Response.json({ detail: "No active DepGuard session." }, { status: 401 });
  }

  const backendUrl = new URL(backendBaseUrl);
  const backendPath = path.map((part) => encodeURIComponent(part)).join("/");
  const requestHasTrailingSlash = request.nextUrl.pathname.endsWith("/");
  const target = new URL(
    `${backendPath}${requestHasTrailingSlash && backendPath ? "/" : ""}${request.nextUrl.search}`,
    `${backendUrl.origin}${backendUrl.pathname.replace(/\/$/, "")}/`,
  );
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  const accept = request.headers.get("accept");
  if (contentType) headers.set("content-type", contentType);
  if (accept) headers.set("accept", accept);
  headers.set("authorization", `Bearer ${token}`);
  const workspaceId = request.cookies.get("depguard_active_workspace")?.value;
  if (workspaceId && /^\d+$/.test(workspaceId)) {
    headers.set("x-workspace-id", workspaceId);
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: "no-store",
  });
  const responseHeaders = new Headers();
  for (const header of ["content-type", "content-disposition", "cache-control"]) {
    const value = upstream.headers.get(header);
    if (value) responseHeaders.set(header, value);
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

type RouteContext = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  return forward(request, (await params).path);
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  return forward(request, (await params).path);
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  return forward(request, (await params).path);
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  return forward(request, (await params).path);
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  return forward(request, (await params).path);
}
