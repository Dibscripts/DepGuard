import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import DashboardPage from "@/components/dashboard/member-overview";
import { loadWorkspaceIdentity } from "@/lib/server-identity";

export const instant = false;

export default async function MemberDashboardPage() {
  await auth.protect();
  const result = await loadWorkspaceIdentity();
  if (result.kind === "READY" && result.identity.role === "ADMIN") redirect("/admin");
  if (result.kind !== "READY") redirect("/workspace");
  return <DashboardPage />;
}
