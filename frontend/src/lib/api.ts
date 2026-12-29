
const API_BASE_URL = "/api/backend";

export interface DepGuardIdentity {
  user_id: number;
  clerk_user_id: string;
  workspace_id: number | null;
  active_workspace_id: number | null;
  active_workspace_name?: string | null;
  role: "ADMIN" | "MEMBER" | null;
  workspaces: WorkspaceOption[];
}

export interface WorkspaceOption {
  workspace_id: number;
  workspace_name: string;
  role: "ADMIN" | "MEMBER";
}

export interface ManagedWorkspaceOption extends WorkspaceOption {
  owner_user_id: number | null;
  owner_name: string | null;
  owner_email: string | null;
  owner_clerk_user_id: string | null;
  is_personal: boolean;
  can_delete: boolean;
  can_access: boolean;
  member_count: number;
  created_at: string;
  archived_at?: string | null;
  deleted_at?: string | null;
  delete_after?: string | null;
  permanent_delete_available?: boolean;
}

export interface WorkspaceDeletionRecord {
  id: number;
  workspace_id: number;
  workspace_name: string;
  owner_clerk_user_id: string | null;
  deleted_by_clerk_user_id: string;
  project_count: number;
  scan_count: number;
  member_count: number;
  created_at: string;
}

export interface WorkspaceMember {
  membership_id: number;
  user_id: number;
  clerk_user_id: string;
  display_name: string | null;
  email: string | null;
  role: "ADMIN" | "MEMBER";
  created_at: string;
}

export interface WorkspaceInvitation {
  id: number;
  email: string;
  status: "PENDING" | "ACCEPTED" | "REVOKED" | "FAILED" | "EXPIRED";
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
}

export interface AuditLogItem {
  id: number;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  details: Record<string, unknown> | null;
  actor: { user_id: number; email: string | null; clerk_user_id: string } | null;
  created_at: string;
}

export interface AuditLogPage {
  items: AuditLogItem[];
  total: number;
  offset: number;
  limit: number;
}

export type WorkspaceInviteResult =
  | { kind: "MEMBER_ADDED"; member: WorkspaceMember }
  | { kind: "INVITATION_SENT"; invitation: WorkspaceInvitation };

export async function getCurrentIdentity(): Promise<DepGuardIdentity> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, { cache: "no-store" });
  if (!response.ok) throw new Error("Unable to load workspace access.");
  return response.json();
}

export async function setActiveWorkspace(workspaceId: number): Promise<WorkspaceOption> {
  const response = await fetch("/api/workspace/active", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workspace_id: workspaceId }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.detail ?? "Unable to switch workspace.");
  }
  return result.workspace as WorkspaceOption;
}

export async function createWorkspace(name: string, description: string): Promise<WorkspaceOption> {
  const response = await fetch("/api/workspace/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, description: description.trim() || null }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to create workspace.");
  if (!result.workspace || !Number.isSafeInteger(result.workspace.workspace_id) || !result.workspace.role) {
    throw new Error("The workspace response was incomplete. Refresh the page and check your workspace list before retrying.");
  }
  return result.workspace as WorkspaceOption;
}

export async function getManagedWorkspaces(): Promise<ManagedWorkspaceOption[]> {
  const response = await fetch(`${API_BASE_URL}/auth/admin/workspaces`, { cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to load managed workspaces.");
  return result as ManagedWorkspaceOption[];
}

async function getWorkspaceLifecycleList(path: string): Promise<ManagedWorkspaceOption[]> {
  const response = await fetch(`${API_BASE_URL}/auth/admin/workspaces/${path}`, { cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to load workspace records.");
  return result as ManagedWorkspaceOption[];
}

export function getArchivedWorkspaces(): Promise<ManagedWorkspaceOption[]> {
  return getWorkspaceLifecycleList("archived");
}

export function getTrashedWorkspaces(): Promise<ManagedWorkspaceOption[]> {
  return getWorkspaceLifecycleList("trash");
}

export async function getWorkspaceDeletionHistory(): Promise<WorkspaceDeletionRecord[]> {
  const response = await fetch(`${API_BASE_URL}/auth/admin/workspaces/deletion-history`, { cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to load deletion history.");
  return result as WorkspaceDeletionRecord[];
}

async function workspaceLifecycleAction(workspaceId: number, action: string, body?: Record<string, unknown>): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/admin/workspaces/${workspaceId}/${action}`, {
    method: "POST",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to update this workspace.");
}

export function archiveWorkspace(workspaceId: number): Promise<void> {
  return workspaceLifecycleAction(workspaceId, "archive");
}

export function unarchiveWorkspace(workspaceId: number): Promise<void> {
  return workspaceLifecycleAction(workspaceId, "unarchive");
}

export function trashWorkspace(workspaceId: number): Promise<void> {
  return workspaceLifecycleAction(workspaceId, "trash");
}

export function restoreWorkspace(workspaceId: number): Promise<void> {
  return workspaceLifecycleAction(workspaceId, "restore");
}

export function permanentlyDeleteWorkspace(workspaceId: number, workspaceName: string): Promise<void> {
  return workspaceLifecycleAction(workspaceId, "permanent-delete", { workspace_name: workspaceName });
}

export async function getPersonalWorkspaceAdminAccess(): Promise<boolean> {
  const response = await fetch(`${API_BASE_URL}/auth/workspace/admin-access`, { cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to load workspace sharing settings.");
  return Boolean(result.shared_with_admin);
}

export async function setPersonalWorkspaceAdminAccess(shared: boolean): Promise<boolean> {
  const response = await fetch(`${API_BASE_URL}/auth/workspace/admin-access`, {
    method: shared ? "POST" : "DELETE",
    headers: { "Content-Type": "application/json" },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to update workspace sharing settings.");
  return shared;
}

export async function createManagedWorkspace(
  name: string,
  description: string,
): Promise<ManagedWorkspaceOption> {
  const response = await fetch(`${API_BASE_URL}/auth/admin/workspaces`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, description: description.trim() || null }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to create managed workspace.");
  return result as ManagedWorkspaceOption;
}

export async function setAdminWorkspace(workspaceId: number): Promise<void> {
  const response = await fetch("/api/admin/workspace/active", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workspace_id: workspaceId }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to open the managed workspace.");
}

export async function getWorkspaceMembers(): Promise<WorkspaceMember[]> {
  const response = await fetch(`${API_BASE_URL}/auth/members`, { cache: "no-store" });
  if (!response.ok) throw new Error("Unable to load workspace members.");
  return response.json();
}

export async function addWorkspaceMember(clerkUserId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/members`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clerk_user_id: clerkUserId }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Unable to add workspace member.");
}

export async function inviteWorkspaceMember(email: string): Promise<WorkspaceInviteResult> {
  const response = await fetch("/api/workspace/invitations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to invite this member.");
  return result as WorkspaceInviteResult;
}

export async function getWorkspaceInvitations(): Promise<WorkspaceInvitation[]> {
  const response = await fetch(`${API_BASE_URL}/auth/invitations`, { cache: "no-store" });
  if (!response.ok) throw new Error("Unable to load workspace invitations.");
  return response.json();
}

export async function revokeWorkspaceInvitation(invitationId: number): Promise<void> {
  const response = await fetch(`/api/workspace/invitations/${invitationId}`, {
    method: "DELETE",
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to revoke this invitation.");
}

export async function getAuditLogs(filters: {
  action?: string;
  entity_type?: string;
  from_date?: string;
  to_date?: string;
  search?: string;
  offset?: number;
  limit?: number;
} = {}): Promise<AuditLogPage> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const response = await fetch(`${API_BASE_URL}/audit-logs/?${params.toString()}`, { cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? "Unable to load workspace audit history.");
  return result as AuditLogPage;
}

export async function updateWorkspaceMemberRole(
  membershipId: number,
  role: "ADMIN" | "MEMBER",
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/members/${membershipId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Unable to update workspace role.");
}

export async function removeWorkspaceMember(membershipId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/auth/members/${membershipId}`, {
    method: "DELETE",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Unable to remove workspace member.");
}

// ==============================
// Scan History
// ==============================

export interface ScanHistoryItem {
  id: number;
  filename: string;
  status: string;
  total_dependencies: number;
  scanned_dependencies: number;
  skipped_dependencies: number;
  failed_dependencies: number;
  vulnerability_summary: Record<string, number> | null;
  source_type?: "UPLOAD" | "GITHUB";
  repository_url?: string | null;
  repository_branch?: string | null;
  created_at: string;
}

export async function getScanHistory(): Promise<ScanHistoryItem[]> {
  const response = await fetch(`${API_BASE_URL}/scan-history/`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch scan history. HTTP status: ${response.status}`
    );
  }

  return response.json();
}

// ==============================
// Vulnerability Data Types
// ==============================

export interface AffectedVersion {
  introduced_version: string | null;
  fixed_version: string | null;
  last_affected_version?: string | null;
  limit_version?: string | null;
}

export interface VulnerabilityReference {
  type?: string;
  url: string;
}

export interface Vulnerability {
  id: string;
  summary?: string | null;
  details?: string | null;
  aliases: string[];
  severity: string;
  cvss: {
    type?: string;
    score?: string;
  }[];
  published?: string | null;
  modified?: string | null;
  affected_versions: AffectedVersion[];
  references: VulnerabilityReference[];
}

// ==============================
// Dependency Scan Result
// ==============================

export interface DependencyScanResult {
  package_name: string;
  ecosystem: string;
  declared_version: string;

  // Vulnerability information
  scan_status: "COMPLETED" | "SKIPPED" | "FAILED";
  vulnerable?: boolean;
  total_vulnerabilities?: number;
  reason?: string;
  vulnerabilities: Vulnerability[];

  // License information
  license_status: "COMPLETED" | "SKIPPED" | "FAILED";
  license: string;
  license_category: string;
  license_error?: string;

  // Outdated information
  outdated_status: "OUTDATED" | "UP_TO_DATE" | "SKIPPED" | "FAILED" | "UNKNOWN";
  latest_version: string | null;
  outdated_error?: string;
}

// ==============================
// Complete Scan Response
// ==============================

export interface ScanAnalysisResponse {
  status: string;
  message: string;
  scan_id: number;
  filename: string;
  total_dependencies: number;

  scanned_dependencies: number;
  skipped_dependencies: number;
  failed_dependencies: number;

  license_scanned_dependencies: number;
  license_skipped_dependencies: number;
  license_failed_dependencies: number;

  outdated_dependencies: number;
  up_to_date_dependencies: number;
  outdated_skipped_dependencies: number;
  outdated_failed_dependencies: number;

  summary: Record<string, number>;
  results: DependencyScanResult[];
}

// ==============================
// Analyze Dependency File
// ==============================

export async function analyzeDependencyFile(
  file: File,
  projectId?: number
): Promise<ScanAnalysisResponse> {
  const formData = new FormData();
  formData.append("file", file);

  if (projectId !== undefined) {
    formData.append("project_id", String(projectId));
  }

  const response = await fetch(`${API_BASE_URL}/scans/analyze`, {
    method: "POST",
    body: formData,
    cache: "no-store",
  });

  // Keep the existing response/error handling below this point.

  if (!response.ok) {
    let message = `Scan failed. HTTP status: ${response.status}`;

    try {
      const errorData = await response.json();

      if (typeof errorData.detail === "string") {
        message = errorData.detail;
      }
    } catch {
      // Keep the default HTTP error message.
    }

    throw new Error(message);
  }

  return response.json();
}

// ==============================
// GitHub Repository Scanning
// ==============================

export interface GitHubScanRequest {
  repo_url: string;
}

export interface GitHubScanResponse extends ScanAnalysisResponse {
  repository: string;
  repository_url: string;
  branch: string;
  manifest_files: string[];
}

export async function scanGitHubRepository(
  repoUrl: string,
  projectId?: number
): Promise<GitHubScanResponse> {
  const response = await fetch(`${API_BASE_URL}/github/scan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      repo_url: repoUrl,
      ...(projectId !== undefined && { project_id: projectId }),
    }),
    cache: "no-store",
  });

  // Keep the existing response/error handling below this point.

  if (!response.ok) {
    let message = `GitHub scan failed. HTTP status: ${response.status}`;

    try {
      const errorData = await response.json();

      if (typeof errorData.detail === "string") {
        message = errorData.detail;
      }
    } catch {
      // Keep the default HTTP error message.
    }

    throw new Error(message);
  }

  return response.json();
}

// ==============================
// Saved Scan History Details
// ==============================

export interface SavedVulnerabilityFinding {
  vulnerability_id: string;
  summary: string | null;
  severity: string;
  aliases: string[] | null;
  affected_versions: AffectedVersion[] | null;
  references: VulnerabilityReference[] | null;
}

export interface SavedScanDependency {
  id: number;
  package_name: string;
  ecosystem: string;
  declared_version: string;
  dependency_type: string | null;

  // Vulnerability information
  scan_status: string;
  vulnerable: boolean;
  total_vulnerabilities: number;

  // License information
  license: string | null;
  license_category: string | null;
  license_status: string;

  // Outdated information
  outdated_status: string;
  latest_version: string | null;

  findings: SavedVulnerabilityFinding[];
}

export interface ScanHistoryDetail extends ScanHistoryItem {
  dependencies: SavedScanDependency[];
}

export async function getScanHistoryDetail(
  scanId: number
): Promise<ScanHistoryDetail> {
  const response = await fetch(
    `${API_BASE_URL}/scan-history/${scanId}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch scan details. HTTP status: ${response.status}`
    );
  }

  return response.json();
}

export type SbomFormat = "cyclonedx" | "spdx";

export function getScanSbomUrl(scanId: number, format: SbomFormat): string {
  return `${API_BASE_URL}/scan-history/${scanId}/sbom/${format}`;
}

// ==============================
// Settings
// ==============================

export interface AppSettings {
  id: number;
  workspace_name: string;
  workspace_description: string | null;
  theme: "light" | "dark" | "system";
  max_file_size_mb: number;
  enable_npm: boolean;
  enable_pypi: boolean;
  updated_at: string | null;
}

export interface SettingsUpdate {
  workspace_name: string;
  workspace_description: string;
  theme: "light" | "dark" | "system";
  max_file_size_mb: number;
  enable_npm: boolean;
  enable_pypi: boolean;
}

export async function getSettings(): Promise<AppSettings> {
  const response = await fetch(`${API_BASE_URL}/settings/`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch settings. HTTP status: ${response.status}`
    );
  }

  return response.json();
}

export async function updateSettings(
  settings: SettingsUpdate
): Promise<AppSettings> {
  const response = await fetch(`${API_BASE_URL}/settings/`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(settings),
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Failed to save settings. HTTP status: ${response.status}`;

    try {
      const errorData = await response.json();

      if (typeof errorData.detail === "string") {
        message = errorData.detail;
      }
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return response.json();
}

// ==============================
// Data Management
// ==============================

export interface DeleteScanResponse {
  status: string;
  message: string;
  deleted_scan_id?: number;
  deleted_count?: number;
  restore_until?: string;
}

export interface CleanupScanCandidate {
  id: number;
  filename: string;
  source_type: "UPLOAD" | "GITHUB";
  status: string;
  created_at: string;
  total_dependencies: number;
  vulnerability_summary: Record<string, number> | null;
  project_id: number | null;
  project_name: string | null;
}

export interface ScanTrashItem {
  id: number;
  filename: string;
  source_type: "UPLOAD" | "GITHUB";
  status: string;
  created_at: string;
  deleted_at: string;
  restore_until: string;
  can_restore: boolean;
  total_dependencies: number;
  project_id: number | null;
  project_name: string | null;
}

export interface ScanPage<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
}

async function scanCleanupResponse<T>(response: Response, fallback: string): Promise<T> {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.detail ?? `${fallback} HTTP status: ${response.status}`);
  return result as T;
}

export async function getCleanupCandidates(filters: {
  project_id?: number;
  status?: string;
  from_date?: string;
  to_date?: string;
  offset?: number;
  limit?: number;
} = {}): Promise<ScanPage<CleanupScanCandidate>> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const response = await fetch(`${API_BASE_URL}/scan-history/cleanup/candidates?${params.toString()}`, { cache: "no-store" });
  return scanCleanupResponse(response, "Unable to load cleanup candidates.");
}

export async function getScanTrash(offset = 0, limit = 100): Promise<ScanPage<ScanTrashItem>> {
  const params = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  const response = await fetch(`${API_BASE_URL}/scan-history/trash?${params.toString()}`, { cache: "no-store" });
  return scanCleanupResponse(response, "Unable to load scan trash.");
}

export async function moveScansToTrash(scanIds: number[]): Promise<{ deleted_count: number; restore_until: string }> {
  const response = await fetch(`${API_BASE_URL}/scan-history/cleanup`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ scan_ids: scanIds }),
    cache: "no-store",
  });
  return scanCleanupResponse(response, "Unable to move scans to trash.");
}

export async function restoreScan(scanId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/scan-history/${scanId}/restore`, { method: "POST", cache: "no-store" });
  await scanCleanupResponse(response, "Unable to restore this scan.");
}

export async function permanentlyDeleteScan(scanId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/scan-history/${scanId}/permanent`, { method: "DELETE", cache: "no-store" });
  await scanCleanupResponse(response, "Unable to permanently delete this scan.");
}

export async function deleteScan(
  scanId: number
): Promise<DeleteScanResponse> {
  const response = await fetch(
    `${API_BASE_URL}/scan-history/${scanId}`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to delete scan. HTTP status: ${response.status}`
    );
  }

  return response.json();
}

export async function deleteAllScans(): Promise<DeleteScanResponse> {
  const response = await fetch(
    `${API_BASE_URL}/scan-history/`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to clear scan history. HTTP status: ${response.status}`
    );
  }

  return response.json();
}

// ==============================
// Projects
// ==============================

export interface Project {
  id: number;
  name: string;
  description: string | null;
  repository_url: string | null;
  is_archived: boolean;
  created_at: string;
}

export interface ProjectCreate {
  name: string;
  description?: string | null;
  repository_url?: string | null;
}

export interface ProjectUpdate {
  name?: string;
  description?: string | null;
  repository_url?: string | null;
}

export interface ProjectLatestScan {
  id: number;
  status: string;
  created_at: string;
}

export interface ProjectLatestCompletedScan {
  id: number;
  total_dependencies: number;
  scanned_dependencies: number;
  skipped_dependencies: number;
  failed_dependencies: number;
  vulnerability_summary: Record<string, number> | null;
}

export interface ProjectSummary {
  project: Project;
  total_scans: number;
  last_scanned_at: string | null;
  latest_scan: ProjectLatestScan | null;
  latest_completed_scan: ProjectLatestCompletedScan | null;
}

export interface ProjectRiskTrendPoint {
  scan_id: number;
  created_at: string;
  total_dependencies: number;
  vulnerable_dependencies: number;
  findings: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  outdated_dependencies: number;
}

async function handleProjectResponse<T>(
  response: Response,
  defaultMessage: string
): Promise<T> {
  if (!response.ok) {
    let message = `${defaultMessage} HTTP status: ${response.status}`;

    try {
      const errorData = await response.json();

      if (typeof errorData.detail === "string") {
        message = errorData.detail;
      }
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export async function getProjects(
  includeArchived = false
): Promise<Project[]> {
  const response = await fetch(
    `${API_BASE_URL}/projects/?include_archived=${includeArchived}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  return handleProjectResponse<Project[]>(
    response,
    "Failed to fetch projects."
  );
}

export async function getProject(
  projectId: number
): Promise<Project> {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  return handleProjectResponse<Project>(
    response,
    "Failed to fetch project."
  );
}

export async function createProject(
  project: ProjectCreate
): Promise<Project> {
  const response = await fetch(`${API_BASE_URL}/projects/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(project),
    cache: "no-store",
  });

  return handleProjectResponse<Project>(
    response,
    "Failed to create project."
  );
}

export async function updateProject(
  projectId: number,
  project: ProjectUpdate
): Promise<Project> {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(project),
      cache: "no-store",
    }
  );

  return handleProjectResponse<Project>(
    response,
    "Failed to update project."
  );
}

export async function getProjectSummary(
  projectId: number
): Promise<ProjectSummary> {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/summary`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  return handleProjectResponse<ProjectSummary>(
    response,
    "Failed to fetch project summary."
  );
}

export async function getProjectRiskTrend(
  projectId: number,
  limit = 12,
): Promise<ProjectRiskTrendPoint[]> {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/risk-trend?limit=${limit}`,
    { method: "GET", headers: { Accept: "application/json" }, cache: "no-store" },
  );
  return handleProjectResponse<ProjectRiskTrendPoint[]>(
    response,
    "Failed to fetch project risk trend.",
  );
}

// Get all scans belonging to a specific project
export async function getProjectScans(
  projectId: number
): Promise<ScanHistoryItem[]> {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/scans`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  return handleProjectResponse<ScanHistoryItem[]>(
    response,
    "Failed to fetch project scans."
  );
}

export interface ScanComparisonDependency {
  package_name: string;
  ecosystem: string;
  version: string;
  vulnerable: boolean;
  vulnerabilities: Array<{ id: string; severity: string; aliases: string[] }>;
  license: string | null;
  license_status: string;
  outdated_status: string;
  latest_version: string | null;
  scan_status: string;
}

export interface ScanDependencyChange {
  type: "ADDED" | "REMOVED" | "CHANGED";
  package_name: string;
  ecosystem: string;
  changed_fields: string[];
  before: ScanComparisonDependency | null;
  after: ScanComparisonDependency | null;
}

export interface ProjectScanComparison {
  base_scan: { id: number; created_at: string };
  target_scan: { id: number; created_at: string };
  summary: {
    base_dependencies: number;
    target_dependencies: number;
    dependencies_added: number;
    dependencies_removed: number;
    dependencies_changed: number;
    vulnerabilities_added: number;
    vulnerabilities_resolved: number;
    outdated_added: number;
    outdated_resolved: number;
  };
  changes: ScanDependencyChange[];
}

export async function compareProjectScans(
  projectId: number,
  baseScanId: number,
  targetScanId: number,
): Promise<ProjectScanComparison> {
  const params = new URLSearchParams({
    base_scan_id: String(baseScanId),
    target_scan_id: String(targetScanId),
  });
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/compare?${params.toString()}`,
    { method: "GET", headers: { Accept: "application/json" }, cache: "no-store" },
  );

  return handleProjectResponse<ProjectScanComparison>(
    response,
    "Failed to compare project scans.",
  );
}

export async function archiveProject(
  projectId: number
): Promise<Project> {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/archive`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  return handleProjectResponse<Project>(
    response,
    "Failed to archive project."
  );
}

export async function restoreProject(
  projectId: number
): Promise<Project> {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}/restore`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  return handleProjectResponse<Project>(
    response,
    "Failed to restore project."
  );
}

export async function deleteProject(
  projectId: number
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/projects/${projectId}`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  await handleProjectResponse<void>(
    response,
    "Failed to delete project."
  );
}
