
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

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
  file: File
): Promise<ScanAnalysisResponse> {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/scans/analyze`, {
    method: "POST",
    body: formData,
    cache: "no-store",
  });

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
  repoUrl: string
): Promise<GitHubScanResponse> {
  const response = await fetch(`${API_BASE_URL}/github/scan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      repo_url: repoUrl,
    }),
    cache: "no-store",
  });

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

// Settings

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


// Data Management

export interface DeleteScanResponse {
  status: string;
  message: string;
  deleted_scan_id?: number;
  deleted_count?: number;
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
