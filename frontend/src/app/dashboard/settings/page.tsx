import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { MemberSettings } from "@/components/dashboard/member-settings";
import { loadWorkspaceIdentity } from "@/lib/server-identity";

export const instant = false;

export default async function MemberSettingsPage() {
  await auth.protect();
  const result = await loadWorkspaceIdentity();
  if (result.kind === "READY" && result.identity.role === "ADMIN") redirect("/admin/settings");
  if (result.kind !== "READY") redirect("/workspace");
  return <MemberSettings workspaceId={result.identity.active_workspace_id!} isWorkspaceOwner={Boolean(result.identity.active_workspace_is_owner)} />;
}
