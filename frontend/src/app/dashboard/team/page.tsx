import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { loadWorkspaceIdentity } from "@/lib/server-identity";

export const instant = false;

export default async function MemberTeamRedirect() {
  await auth.protect();
  const result = await loadWorkspaceIdentity();
  if (result.kind === "READY" && result.identity.role === "ADMIN") redirect("/admin/team");
  if (result.kind !== "READY") redirect("/workspace");
  redirect("/dashboard");
}
