
"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { VulnerabilityCard } from "@/components/dashboard/vulnerability-card";
import {
  UploadCloud,
  FileJson,
  FileText,
  X,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  CheckCircle2,
  Search,
  GitBranch,
  FolderKanban,
} from "lucide-react";

import {
  analyzeDependencyFile,
  scanGitHubRepository,
  getSettings,
  getProject,
  type Project,
  type ScanAnalysisResponse,
  type GitHubScanResponse,
} from "@/lib/api";

function NewScanPageContent() {
  const searchParams = useSearchParams();
  const projectIdParam = searchParams.get("projectId");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScanAnalysisResponse | null>(null);

  const [githubUrl, setGithubUrl] = useState("");
  const [githubScanning, setGithubScanning] = useState(false);
  const [githubError, setGithubError] = useState("");
  const [githubResult, setGithubResult] = useState<GitHubScanResponse | null>(null);

  const [enabledEcosystems, setEnabledEcosystems] = useState({
    npm: false,
    pypi: false,
  });

  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");
  const [maxFileSizeMb, setMaxFileSizeMb] = useState(1);

  const [projectId, setProjectId] = useState<number | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [projectLoading, setProjectLoading] = useState(false);
  const [projectError, setProjectError] = useState("");

  const MAX_FILE_SIZE = maxFileSizeMb * 1024 * 1024;
  const noEcosystemsEnabled = !enabledEcosystems.npm && !enabledEcosystems.pypi;
  const isBusy = isScanning || githubScanning;

  useEffect(() => {
    async function loadEcosystemSettings() {
      try {
        setSettingsError("");
        const settings = await getSettings();
        setEnabledEcosystems({
          npm: settings.enable_npm,
          pypi: settings.enable_pypi,
        });
        setMaxFileSizeMb(settings.max_file_size_mb || 1);
      } catch (err) {
        setSettingsError(
          err instanceof Error ? err.message : "Unable to load scanning preferences."
        );
      } finally {
        setSettingsLoading(false);
      }
    }

    loadEcosystemSettings();
  }, []);

  useEffect(() => {
    if (!projectIdParam) {
      queueMicrotask(() => {
        setProjectId(null);
        setProject(null);
        setProjectError("");
      });
      return;
    }

    const parsedId = Number(projectIdParam);

    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      queueMicrotask(() => setProjectError("Invalid project ID."));
      return;
    }

    let cancelled = false;

    async function loadProject() {
      try {
        setProjectLoading(true);
        setProjectError("");

        const result = await getProject(parsedId);

        if (cancelled) return;

        setProjectId(parsedId);
        setProject(result);

        if (result.is_archived) {
          setProjectError(
            "This project is archived. Restore it before starting a scan."
          );
        }
      } catch (err) {
        if (cancelled) return;

        setProjectError(
          err instanceof Error
            ? err.message
            : "Unable to load the selected project."
        );
      } finally {
        if (!cancelled) {
          setProjectLoading(false);
        }
      }
    }

    loadProject();

    return () => {
      cancelled = true;
    };
  }, [projectIdParam]);


function validateFile(file: File) {
  setError("");
  setScanResult(null);
  setGithubResult(null);

  const npmFiles = [
    "package.json",
    "package-lock.json",
  ];

  const pythonFiles = [
    "requirements.txt",
    "poetry.lock",
    "Pipfile.lock",
    "uv.lock",
  ];

  if (!npmFiles.includes(file.name) && !pythonFiles.includes(file.name)) {
    setSelectedFile(null);
    setError(
      "Unsupported file. Please select a supported dependency file."
    );
    return;
  }

  if (npmFiles.includes(file.name) && !enabledEcosystems.npm) {
    setSelectedFile(null);
    setError("npm scanning is disabled in Settings.");
    return;
  }

  if (pythonFiles.includes(file.name) && !enabledEcosystems.pypi) {
    setSelectedFile(null);
    setError("PyPI scanning is disabled in Settings.");
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    setSelectedFile(null);
    setError("File size must not exceed 1 MB.");
    return;
  }

  setSelectedFile(file);
}

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) validateFile(file);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (
      settingsLoading || settingsError || isBusy || noEcosystemsEnabled ||
      projectLoading || projectError || project?.is_archived
    ) return;

    const file = event.dataTransfer.files?.[0];
    if (file) validateFile(file);
  }

  function removeFile() {
    setSelectedFile(null);
    setError("");
    setScanResult(null);
    setGithubResult(null);
  }

  async function handleStartScan() {
    if (
      !selectedFile || isBusy || settingsLoading || settingsError ||
      projectLoading || projectError || project?.is_archived
    ) return;

    setError("");
    setGithubError("");
    setGithubResult(null);
    setScanResult(null);
    setIsScanning(true);

    try {
      const result = await analyzeDependencyFile(
        selectedFile,
        projectId ?? undefined
      );
      setScanResult(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred during scanning."
      );
    } finally {
      setIsScanning(false);
    }
  }

  async function handleGitHubScan() {
    if (
      !githubUrl.trim() || isBusy || settingsLoading ||
      settingsError || noEcosystemsEnabled || projectLoading ||
      projectError || project?.is_archived
    ) return;

    setGithubError("");
    setError("");
    setSelectedFile(null);
    setScanResult(null);
    setGithubResult(null);
    setGithubScanning(true);

    try {
      const result = await scanGitHubRepository(
        githubUrl.trim(),
        projectId ?? undefined
      );
      setGithubResult(result);
      setScanResult(result);
    } catch (err) {
      setGithubError(
        err instanceof Error ? err.message : "An unexpected error occurred during GitHub scanning."
      );
    } finally {
      setGithubScanning(false);
    }
  }

  const summary = scanResult?.summary ?? {};

  return (
    <div className="mx-auto max-w-4xl">
      {/* Introduction */}
      <div className="mb-8">
        <div className="mb-3 flex items-center gap-2 text-primary">
          <ShieldCheck size={20} />
          <span className="text-sm font-semibold">Dependency Security Scanner</span>
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Start a New Scan
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          Scan dependencies from a GitHub repository or upload a dependency manifest
          to identify vulnerabilities, analyze licenses and detect outdated packages.
        </p>
      </div>

      {projectLoading && (
        <div className="mb-6 rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          Loading project information...
        </div>
      )}

      {project && !projectLoading && (
        <div className="mb-6 rounded-xl border border-primary/30 bg-primary/5 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck size={19} className="text-primary" />
                <h3 className="font-semibold text-foreground">
                  Scanning Project: {project.name}
                </h3>
              </div>
              <p className="mt-2 text-xs text-muted">
                This scan will automatically be associated with this project.
              </p>
            </div>
            <Link
              href={`/dashboard/projects/${project.id}`}
              className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-surface px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/5"
            >
              <FolderKanban size={15} />
              Project dashboard
            </Link>
          </div>
        </div>
      )}

      {projectError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
        >
          <AlertCircle size={18} className="shrink-0" />
          {projectError}
        </div>
      )}

      {/* GitHub Repository Scanning */}
      <div className="mb-6 rounded-xl border border-border bg-surface p-6 sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <GitBranch size={24} className="text-primary" />
          <div>
            <h3 className="font-semibold text-foreground">Scan GitHub Repository</h3>
            <p className="mt-1 text-xs text-muted">
              Scan dependencies directly from a public GitHub repository.
            </p>
          </div>
        </div>

        <label htmlFor="github-repository-url" className="mb-2 block text-sm font-medium text-foreground">
          Repository URL
        </label>
        <input
          id="github-repository-url"
          type="url"
          value={githubUrl}
          onChange={(event) => {
            setGithubUrl(event.target.value);
            setGithubError("");
            setGithubResult(null);
            setScanResult(null);
      }}
          placeholder="https://github.com/facebook/react"
          disabled={
            isBusy || settingsLoading || !!settingsError || noEcosystemsEnabled ||
            projectLoading || !!projectError
          }
          className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 disabled:opacity-50"
        />

        {githubError && (
          <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
            <AlertCircle size={18} className="shrink-0" />
            {githubError}
          </div>
        )}

        <button
          type="button"
          onClick={handleGitHubScan}
          disabled={
            !githubUrl.trim() || isBusy || settingsLoading || !!settingsError ||
            noEcosystemsEnabled || projectLoading || !!projectError
          }
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
        >
          {githubScanning ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Scanning GitHub Repository...
            </>
          ) : (
            <>
              <Search size={18} />
              Scan Repository
            </>
          )}
        </button>

        {githubScanning && (
          <p role="status" className="mt-3 text-center text-xs text-muted">
            Retrieving repository manifests and analyzing dependencies. Please wait...
          </p>
        )}
        <p className="mt-3 text-xs text-muted">
          Supports public repositories with root-level package.json and requirements.txt files.
        </p>
      </div>

      {/* File Upload Section */}
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <div className="mb-6">
          <h3 className="text-base font-semibold text-foreground">Upload dependency file</h3>
          <p className="mt-1 text-sm text-muted">Select a supported dependency manifest.</p>
        </div>

        {/* Ecosystem Preferences */}
        <div className="mb-5 rounded-lg border border-border bg-surface-secondary/30 p-4">
          <p className="mb-3 text-xs font-semibold text-foreground">Enabled Ecosystems</p>

          {settingsLoading ? (
            <div className="flex items-center gap-2 text-xs text-muted">
              <LoaderCircle size={14} className="animate-spin" />
              Loading scanning preferences...
            </div>
          ) : settingsError ? (
            <div className="flex items-start gap-2 text-xs text-danger">
              <AlertCircle size={15} className="shrink-0" />
              <span>Unable to load settings: {settingsError}</span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                enabledEcosystems.npm ? "bg-success/10 text-success" : "bg-surface-secondary text-muted"
              }`}>
                npm {enabledEcosystems.npm ? "Enabled" : "Disabled"}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                enabledEcosystems.pypi ? "bg-success/10 text-success" : "bg-surface-secondary text-muted"
              }`}>
                PyPI {enabledEcosystems.pypi ? "Enabled" : "Disabled"}
              </span>
            </div>
          )}

          {!settingsLoading && !settingsError && noEcosystemsEnabled && (
            <p className="mt-3 text-xs text-warning">
              No ecosystems are enabled. Please enable at least one ecosystem in Settings.
            </p>
          )}
        </div>

        {/* File Upload Area */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Choose a dependency file to upload"
          aria-disabled={
            isBusy || settingsLoading || !!settingsError || noEcosystemsEnabled ||
            projectLoading || !!projectError
          }
          onKeyDown={(event) => {
            if (
              (event.key === "Enter" || event.key === " ") &&
              !isBusy && !settingsLoading && !settingsError && !noEcosystemsEnabled &&
              !projectLoading && !projectError && !project?.is_archived
            ) {
              event.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            if (
              !isBusy && !settingsLoading && !settingsError && !noEcosystemsEnabled &&
              !projectLoading && !projectError && !project?.is_archived
            ) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => {
            if (
              !isBusy && !settingsLoading && !settingsError && !noEcosystemsEnabled &&
              !projectLoading && !projectError && !project?.is_archived
            ) {
              fileInputRef.current?.click();
            }
          }}
          className={`flex min-h-[220px] flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-8 text-center transition-colors ${
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/60 hover:bg-surface-secondary/40"
          } ${
            isBusy || settingsLoading || settingsError || noEcosystemsEnabled ||
            projectLoading || projectError || project?.is_archived
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer"
          } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UploadCloud size={28} />
          </div>
          <p className="text-sm font-semibold text-foreground">Drag and drop your file here</p>
          <p className="mt-2 text-xs text-muted">or click to browse your computer</p>
          <span className="mt-5 rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-foreground">
            Choose file
          </span>
          <p className="mt-4 text-[11px] text-muted">
            Supported: enabled ecosystems only · Maximum {maxFileSizeMb} MB
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.txt,.lock"
            onChange={handleFileChange}
            disabled={
            isBusy || settingsLoading || !!settingsError || noEcosystemsEnabled ||
            projectLoading || !!projectError
          }
            className="hidden"
          />
        </div>

        {error && (
          <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {selectedFile && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-secondary/40 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {selectedFile.name === "package.json" ? <FileJson size={21} /> : <FileText size={21} />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{selectedFile.name}</p>
                <p className="mt-1 text-xs text-muted">{(selectedFile.size / 1024).toFixed(2)} KB</p>
              </div>
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={removeFile}
              aria-label="Remove selected file"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleStartScan}
          disabled={
            !selectedFile || isBusy || settingsLoading || !!settingsError ||
            noEcosystemsEnabled || projectLoading || !!projectError
          }
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isScanning ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Scanning dependencies...
            </>
          ) : (
            <>
              <Search size={18} />
              Start Security Scan
            </>
          )}
        </button>

        {isScanning && (
          <p role="status" className="mt-3 text-center text-xs text-muted">
            Checking vulnerabilities, package licenses and available versions. Please wait...
          </p>
        )}
      </div>

      {/* Scan Results */}
      {scanResult && (
        <div className="mt-8 space-y-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="text-success" size={24} />
            <div>
              <h3 className="font-semibold text-foreground">Scan completed successfully</h3>
              <p className="text-xs text-muted">
                Scan ID: {scanResult.scan_id} · {scanResult.filename}
              </p>
            </div>
          </div>

          {projectId && (
            <Link
              href={`/dashboard/projects/${projectId}`}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              <FolderKanban size={16} />
              View updated project dashboard
            </Link>
          )}

          {githubResult && (
            <div className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center gap-2">
                <GitBranch size={19} className="text-primary" />
                <h3 className="font-semibold text-foreground">GitHub Repository Details</h3>
              </div>
              <p className="mt-3 text-sm font-medium text-foreground">{githubResult.repository}</p>
              <a
                href={githubResult.repository_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 block break-all text-xs text-primary hover:underline"
              >
                {githubResult.repository_url}
              </a>
              <p className="mt-3 text-xs text-muted">Branch: {githubResult.branch}</p>
              <p className="mt-2 text-xs text-muted">
                Manifest files: {githubResult.manifest_files.join(", ")}
              </p>
            </div>
          )}

          {/* Dependency Summary */}
<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
  {[
    {
      label: "Total dependencies",
      value: scanResult.total_dependencies,
      color: "text-primary",
    },
    {
      label: "Scanned",
      value: scanResult.scanned_dependencies,
      color: "text-success",
    },
    {
      label: "Skipped",
      value: scanResult.skipped_dependencies,
      color: "text-muted",
    },
    {
      label: "Failed",
      value: scanResult.failed_dependencies,
      color: "text-danger",
    },
  ].map((item) => (
    <div
      key={item.label}
      className="rounded-xl border border-border bg-surface p-4"
    >
      <p className="text-xs text-muted">{item.label}</p>
      <p className={`mt-2 text-2xl font-semibold ${item.color}`}>
        {item.value}
      </p>
    </div>
  ))}
</div>

          {/* Vulnerability Summary */}
<div className="rounded-xl border border-border bg-surface p-5">
  <h3 className="font-semibold text-foreground">
    Vulnerability Summary
  </h3>

  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
    {[
      {
        label: "Critical",
        value: summary.critical ?? 0,
        color: "text-danger",
      },
      {
        label: "High",
        value: summary.high ?? 0,
        color: "text-orange-600",
      },
      {
        label: "Medium",
        value: summary.medium ?? 0,
        color: "text-warning",
      },
      {
        label: "Low",
        value: summary.low ?? 0,
        color: "text-primary",
      },
      {
        label: "Unknown",
        value: summary.unknown ?? 0,
        color: "text-muted",
      },
    ].map((item) => (
      <div
        key={item.label}
        className="rounded-lg bg-surface-secondary/50 p-3"
      >
        <p className="text-xs text-muted">{item.label}</p>
        <p className={`mt-2 text-xl font-semibold ${item.color}`}>
          {item.value}
        </p>
      </div>
    ))}
  </div>
</div>

          {/* Outdated Dependency Summary */}
<div className="rounded-xl border border-border bg-surface p-5">
  <h3 className="font-semibold text-foreground">
    Outdated Dependency Summary
  </h3>

  <p className="mt-1 text-xs text-muted">
    Comparison with the latest versions available in package registries.
  </p>

  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
    {[
      {
        label: "Outdated",
        value: scanResult.outdated_dependencies,
        color: "text-warning",
      },
      {
        label: "Up to date",
        value: scanResult.up_to_date_dependencies,
        color: "text-success",
      },
      {
        label: "Skipped",
        value: scanResult.outdated_skipped_dependencies,
        color: "text-muted",
      },
      {
        label: "Failed",
        value: scanResult.outdated_failed_dependencies,
        color: "text-danger",
      },
    ].map((item) => (
      <div
        key={item.label}
        className="rounded-lg bg-surface-secondary/50 p-3"
      >
        <p className="text-xs text-muted">{item.label}</p>
        <p className={`mt-2 text-xl font-semibold ${item.color}`}>
          {item.value}
        </p>
      </div>
    ))}
  </div>
</div>

          {/* Dependency Analysis */}
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="border-b border-border px-5 py-4">
              <h3 className="font-semibold text-foreground">Dependency Analysis</h3>
              <p className="mt-1 text-xs text-muted">
                Vulnerability, license and version information for each dependency.
              </p>
            </div>

            <div className="divide-y divide-border">
              {scanResult.results.map((dependency, index) => (
                <div key={`${dependency.package_name}-${index}`} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="font-semibold text-foreground">{dependency.package_name}</h4>
                      <p className="mt-1 text-xs text-muted">
                        {dependency.ecosystem} · Version: {dependency.declared_version}
                      </p>
                    </div>
                    <span className="rounded-full bg-surface-secondary px-3 py-1 text-xs font-medium text-foreground">
                      {dependency.scan_status}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-muted">
                    {dependency.total_vulnerabilities ?? 0} vulnerability findings
                  </p>
                  {dependency.reason && (
                    <p className="mt-2 text-xs text-warning">{dependency.reason}</p>
                  )}

                  <div className="mt-4 rounded-lg border border-border bg-surface-secondary/30 p-4">
                    <h5 className="text-sm font-semibold text-foreground">License Analysis</h5>
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted">License</p>
                        <p className="mt-1 text-sm font-medium text-foreground">{dependency.license}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted">Category</p>
                        <p className="mt-1 text-sm font-medium text-foreground">{dependency.license_category}</p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-muted">Status: {dependency.license_status}</p>
                  </div>

                  <div className="mt-3 rounded-lg border border-border bg-surface-secondary/30 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="text-sm font-semibold text-foreground">Version Analysis</h5>
                      <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                        dependency.outdated_status === "OUTDATED"
                          ? "bg-warning/10 text-warning"
                          : dependency.outdated_status === "UP_TO_DATE"
                            ? "bg-success/10 text-success"
                            : "bg-surface-secondary text-muted"
                      }`}>
                        {dependency.outdated_status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-muted">Declared version</p>
                        <p className="mt-1 text-sm font-medium text-foreground">{dependency.declared_version}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted">Latest available version</p>
                        <p className="mt-1 text-sm font-medium text-foreground">
                          {dependency.latest_version ?? "Not available"}
                        </p>
                      </div>
                    </div>
                    {dependency.outdated_error && (
                      <p className="mt-3 text-xs text-warning">{dependency.outdated_error}</p>
                    )}
                  </div>

                  {dependency.vulnerabilities.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {dependency.vulnerabilities.map((vulnerability, vulnIndex) => (
                        <VulnerabilityCard
                          key={`${vulnerability.id}-${vulnIndex}`}
                          vulnerability={vulnerability}
                          packageName={dependency.package_name}
                          ecosystem={dependency.ecosystem}
                          currentVersion={dependency.declared_version}
                        />
                      ))}
                    </div>
                  )}

                  {dependency.scan_status === "COMPLETED" &&
                    dependency.vulnerabilities.length === 0 && (
                      <p className="mt-3 text-xs text-success">
                        No vulnerabilities were returned for this dependency.
                      </p>
                    )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Information Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center gap-2 text-foreground">
            <FileJson size={19} className="text-primary" />
            <h3 className="text-sm font-semibold">npm projects</h3>
          </div>
          <p className="text-xs leading-6 text-muted">
            Upload package.json to analyze your npm dependencies, including development and optional dependencies.
          </p>
          <p className="mt-3 text-xs font-medium">
            {enabledEcosystems.npm ? (
              <span className="text-success">npm scanning enabled</span>
            ) : (
              <span className="text-muted">npm scanning disabled in Settings</span>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center gap-2 text-foreground">
            <FileText size={19} className="text-primary" />
            <h3 className="text-sm font-semibold">Python projects</h3>
          </div>
          <p className="text-xs leading-6 text-muted">
            Upload requirements.txt, poetry.lock, Pipfile.lock or uv.lock to analyze your Python dependencies.
          </p>
          <p className="mt-3 text-xs font-medium">
            {enabledEcosystems.pypi ? (
              <span className="text-success">PyPI scanning enabled</span>
            ) : (
              <span className="text-muted">PyPI scanning disabled in Settings</span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function NewScanPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-xl border border-border bg-surface p-6 text-sm text-muted">
          Loading scan options...
        </div>
      }
    >
      <NewScanPageContent />
    </Suspense>
  );
}
