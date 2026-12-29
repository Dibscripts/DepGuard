import { auth } from "@clerk/nextjs/server";
import { WorkspaceCreateForm } from "@/components/workspace/workspace-create-form";

export const instant = false;

export default async function NewWorkspacePage() {
  await auth.protect();
  return <WorkspaceCreateForm />;
}
