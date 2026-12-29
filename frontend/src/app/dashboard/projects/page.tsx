
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";

import {
  FolderKanban,
  ScanSearch,
  ShieldAlert,
  Clock,
  Plus,
  Search,
  RefreshCw,
  AlertTriangle,
  FolderOpen,
  GitBranch,
  ArrowRight,
  Pencil,
  MoreHorizontal,
  Archive,
  RotateCcw,
  X,
} from "lucide-react";

import {
  getProjects,
  getProjectSummary,
  createProject,
  updateProject,
  archiveProject,
  restoreProject,
  type Project,
  type ProjectSummary,
  type ProjectCreate,
  type ProjectUpdate,
} from "@/lib/api";

import { StatCard } from "@/components/dashboard/stat-card";

type ProjectFilter = "ALL" | "SCANNED" | "NEVER_SCANNED" | "FAILED" | "ARCHIVED";

type ProjectSort =
  | "RECENTLY_SCANNED"
  | "NAME"
  | "RECENTLY_CREATED";

interface ProjectWithSummary {
  project: Project;
  summary: ProjectSummary | null;
}

// ==============================
// Helper Functions
// ==============================

function formatDate(value: string | null): string {
  if (!value) return "Never";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getScanStatus(status: string | undefined) {
  switch (status?.toUpperCase()) {
    case "COMPLETED":
      return {
        label: "Completed",
        className: "bg-emerald-500/10 text-emerald-600",
      };

    case "FAILED":
      return {
        label: "Failed",
        className: "bg-danger/10 text-danger",
      };

    case "PARTIAL":
    case "PARTIALLY_COMPLETED":
      return {
        label: "Partial",
        className: "bg-warning/10 text-warning",
      };

    case "RUNNING":
    case "IN_PROGRESS":
      return {
        label: "Running",
        className: "bg-primary/10 text-primary",
      };

    default:
      return {
        label: "Not scanned",
        className: "bg-surface-secondary text-muted",
      };
  }
}

// ==============================
// Project Card
// ==============================

function ProjectCard({
  item,
  onEdit,
  onArchive,
  onRestore,
}: {
  item: ProjectWithSummary;
  onEdit: (project: Project) => void;
  onArchive: (project: Project) => void;
  onRestore: (project: Project) => void;
}) {
  const { project, summary } = item;
  const [menuOpen, setMenuOpen] = useState(false);
  const isArchived = Boolean((project as Project & { is_archived?: boolean }).is_archived);

  const latestScan = summary?.latest_scan;

  const completedScan =
    latestScan?.status?.toUpperCase() === "COMPLETED"
      ? summary?.latest_completed_scan
      : null;

  const vulnerabilities = completedScan?.vulnerability_summary;

  const status = getScanStatus(latestScan?.status);

  const totalFindings = vulnerabilities?.total ?? 0;
  const critical = vulnerabilities?.critical ?? 0;
  const high = vulnerabilities?.high ?? 0;

  return (
    <article className="group rounded-xl border border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">

      {/* Card Header */}
      <div className="flex items-start justify-between gap-3">

        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FolderKanban size={21} />
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-semibold text-foreground">
              {project.name}
            </h3>

            <p className="mt-1 text-xs text-muted">
              {summary?.total_scans ?? 0}{" "}
              {(summary?.total_scans ?? 0) === 1 ? "scan" : "scans"}
            </p>
          </div>
        </div>

        <div className="relative flex shrink-0 items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${isArchived ? "bg-surface-secondary text-muted" : status.className}`}
          >
            {isArchived ? "Archived" : status.label}
          </span>

          {!isArchived && (
            <button
              type="button"
              onClick={() => onEdit(project)}
              aria-label={`Edit ${project.name}`}
              title="Edit project"
              className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-secondary hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <Pencil size={15} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={`More actions for ${project.name}`}
            aria-expanded={menuOpen}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-secondary hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <MoreHorizontal size={17} />
          </button>

          {menuOpen && (
            <>
              <button
                type="button"
                aria-label="Close project actions"
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-10 z-20 w-40 rounded-lg border border-border bg-surface p-1 shadow-lg">
                {isArchived ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onRestore(project);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-surface-secondary"
                  >
                    <RotateCcw size={15} />
                    Restore
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onArchive(project);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-danger hover:bg-danger/10"
                  >
                    <Archive size={15} />
                    Archive
                  </button>
                )}
              </div>
            </>
          )}
        </div>

      </div>

      {/* Description */}
      {project.description && (
        <p className="mt-4 line-clamp-2 text-sm leading-6 text-muted">
          {project.description}
        </p>
      )}

      {/* Repository */}
      {project.repository_url && (
        <a
          href={project.repository_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex min-w-0 items-center gap-2 text-xs text-muted transition-colors hover:text-primary"
        >
          <GitBranch size={14} className="shrink-0" />
          <span className="truncate">{project.repository_url}</span>
        </a>
      )}

      {/* Vulnerability Summary */}
      <div className="mt-5 border-t border-border pt-4">
        <p className="mb-3 text-xs font-medium text-muted">
          Latest scan findings
        </p>

        {completedScan ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger">
              {critical} Critical
            </span>

            <span className="rounded-md bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
              {high} High
            </span>

            <span className="rounded-md bg-surface-secondary px-2.5 py-1 text-xs font-medium text-muted">
              {totalFindings} Total
            </span>
          </div>
        ) : (
          <p className="text-xs text-muted">
            {latestScan
              ? "Latest scan did not complete successfully."
              : "No completed scan available yet."}
          </p>
        )}
      </div>

      {/* Card Footer */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted">
          <Clock size={14} />

          <span>
            {formatDate(summary?.last_scanned_at ?? null)}
          </span>
        </div>

        <Link
          href={`/dashboard/projects/${project.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
        >
          View Project

          <ArrowRight
            size={14}
            className="transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>

    </article>
  );
}

// ==============================
// Projects Page
// ==============================

export default function ProjectsPage() {

  // Project Data
  const [projects, setProjects] = useState<ProjectWithSummary[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [summaryErrors, setSummaryErrors] = useState(0);

  // Search, Filter and Sorting
  const [search, setSearch] = useState("");

  const [filter, setFilter] =
    useState<ProjectFilter>("ALL");

  const [sort, setSort] =
    useState<ProjectSort>("RECENTLY_SCANNED");

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);

  const [editingProject, setEditingProject] =
    useState<Project | null>(null);

  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [repositoryUrl, setRepositoryUrl] = useState("");

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // ==============================
  // Load Projects
  // ==============================

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setSummaryErrors(0);

      const data = await getProjects(true);

      const summaryResults = await Promise.allSettled(
        data.map((project) => getProjectSummary(project.id))
      );

      const failedCount = summaryResults.filter(
        (result) => result.status === "rejected"
      ).length;

      const items: ProjectWithSummary[] = data.map(
        (project, index) => {
          const result = summaryResults[index];

          return {
            project,
            summary:
              result.status === "fulfilled"
                ? result.value
                : null,
          };
        }
      );

      setProjects(items);
      setSummaryErrors(failedCount);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load projects."
      );

    } finally {
      setLoading(false);
    }
  }, []);

  // ==============================
  // Create Modal
  // ==============================

  const openCreateModal = () => {
    setEditingProject(null);

    setProjectName("");
    setProjectDescription("");
    setRepositoryUrl("");

    setFormError(null);
    setModalOpen(true);
  };

  // ==============================
  // Edit Modal
  // ==============================

  const openEditModal = (project: Project) => {
    setEditingProject(project);

    setProjectName(project.name);
    setProjectDescription(project.description ?? "");
    setRepositoryUrl(project.repository_url ?? "");

    setFormError(null);
    setModalOpen(true);
  };

  // ==============================
  // Close Modal
  // ==============================

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingProject(null);
    setFormError(null);
  };

  // ==============================
  // Save Project
  // ==============================

  const handleProjectSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const name = projectName.trim();

    if (!name) {
      setFormError("Project name is required.");
      return;
    }

    const projectData = {
      name,
      description: projectDescription.trim() || null,
      repository_url: repositoryUrl.trim() || null,
    };

    try {
      setSaving(true);
      setFormError(null);

      if (editingProject) {
        await updateProject(
          editingProject.id,
          projectData as ProjectUpdate
        );
      } else {
        await createProject(
          projectData as ProjectCreate
        );
      }

      setModalOpen(false);
      setEditingProject(null);

      await loadProjects();

    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save project."
      );

    } finally {
      setSaving(false);
    }
  };

  const updateProjectArchiveState = async (project: Project, action: "archive" | "restore") => {
    if (action === "archive") {
      const confirmed = window.confirm(
        `Archive "${project.name}"? Its scan history will be preserved.`
      );
      if (!confirmed) return;
    }

    try {
      if (action === "archive") await archiveProject(project.id);
      else await restoreProject(project.id);
      await loadProjects();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : `Unable to ${action} project.`);
    }
  };

  const handleArchiveProject = (project: Project) =>
    updateProjectArchiveState(project, "archive");

  const handleRestoreProject = (project: Project) =>
    updateProjectArchiveState(project, "restore");

  // ==============================
  // Initial Load
  // ==============================

  useEffect(() => {
    queueMicrotask(() => {
      void loadProjects();
    });
  }, [loadProjects]);

  // ==============================
  // Search, Filter and Sort
  // ==============================

  const filteredProjects = useMemo(() => {

    const query = search.trim().toLowerCase();

    const result = projects.filter(({ project, summary }) => {

      const matchesSearch =
        !query ||
        project.name.toLowerCase().includes(query) ||
        project.description?.toLowerCase().includes(query) ||
        project.repository_url?.toLowerCase().includes(query);

      const status =
        summary?.latest_scan?.status?.toUpperCase();

      const isArchived = Boolean((project as Project & { is_archived?: boolean }).is_archived);
      let matchesFilter = filter === "ARCHIVED" ? isArchived : !isArchived;

      if (filter === "SCANNED") {
        matchesFilter = matchesFilter && (summary?.total_scans ?? 0) > 0;
      } else if (filter === "NEVER_SCANNED") {
        matchesFilter = matchesFilter && (summary?.total_scans ?? 0) === 0;
      } else if (filter === "FAILED") {
        matchesFilter = matchesFilter && (
          status === "FAILED" ||
          status === "PARTIAL" ||
          status === "PARTIALLY_COMPLETED"
        );
      }

      return matchesSearch && matchesFilter;
    });

    return result.sort((a, b) => {

      if (sort === "NAME") {
        return a.project.name.localeCompare(b.project.name);
      }

      if (sort === "RECENTLY_CREATED") {
        return (
          new Date(b.project.created_at).getTime() -
          new Date(a.project.created_at).getTime()
        );
      }

      const dateA = a.summary?.last_scanned_at
        ? new Date(a.summary.last_scanned_at).getTime()
        : 0;

      const dateB = b.summary?.last_scanned_at
        ? new Date(b.summary.last_scanned_at).getTime()
        : 0;

      return dateB - dateA;
    });

  }, [projects, search, filter, sort]);

  // ==============================
  // Summary Statistics
  // ==============================

  const activeProjects = projects.filter(
    (item) => !Boolean((item.project as Project & { is_archived?: boolean }).is_archived)
  );

  const totalScans = activeProjects.reduce(
    (total, item) =>
      total + (item.summary?.total_scans ?? 0),
    0
  );

  const latestFindings = activeProjects.reduce((total, item) => {

    const latestScan = item.summary?.latest_scan;

    const completedScan =
      latestScan?.status?.toUpperCase() === "COMPLETED"
        ? item.summary?.latest_completed_scan
        : null;

    return (
      total +
      (completedScan?.vulnerability_summary?.total ?? 0)
    );

  }, 0);

  const latestScannedDate = activeProjects
    .map((item) => item.summary?.last_scanned_at)
    .filter((date): date is string => Boolean(date))
    .sort(
      (a, b) =>
        new Date(b).getTime() - new Date(a).getTime()
    )[0];

  const filterOptions: {
    label: string;
    value: ProjectFilter;
  }[] = [
    { label: "All Projects", value: "ALL" },
    { label: "Scanned", value: "SCANNED" },
    { label: "Never Scanned", value: "NEVER_SCANNED" },
    { label: "Failed", value: "FAILED" },
    { label: "Archived", value: "ARCHIVED" },
  ];

  // ==============================
  // Page UI
  // ==============================

  return (
    <div>

      {/* Page Header */}
      <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

        <div>
          <p className="text-sm text-muted">
            Workspace
          </p>

          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Your Projects
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
            Organize your applications, monitor dependency security
            and review project scan results.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-primary-hover hover:shadow-md active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          <Plus size={17} />
          New Project
        </button>

      </div>

      {/* Create / Edit Project Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-xl"
          >

            {/* Modal Header */}
            <div className="mb-6 flex items-start justify-between gap-4">

              <div>
                <h2
                  id="project-modal-title"
                  className="text-xl font-semibold text-foreground"
                >
                  {editingProject
                    ? "Edit Project"
                    : "Create Project"}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  {editingProject
                    ? "Update your project information."
                    : "Add a project to organize your dependency scans."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-secondary hover:text-foreground disabled:opacity-50"
              >
                <X size={19} />
              </button>

            </div>

            {/* Modal Form */}
            <form
              onSubmit={handleProjectSubmit}
              className="space-y-5"
            >

              {/* Project Name */}
              <div>
                <label
                  htmlFor="project-name"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  Project Name{" "}
                  <span className="text-danger">*</span>
                </label>

                <input
                  id="project-name"
                  type="text"
                  value={projectName}
                  onChange={(event) =>
                    setProjectName(event.target.value)
                  }
                  placeholder="Enter project name"
                  maxLength={100}
                  required
                  autoFocus
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10"
                />

                <p className="mt-1 text-right text-xs text-muted">
                  {projectName.length}/100
                </p>
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="project-description"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  Description
                </label>

                <textarea
                  id="project-description"
                  value={projectDescription}
                  onChange={(event) =>
                    setProjectDescription(event.target.value)
                  }
                  placeholder="Describe your project (optional)"
                  rows={3}
                  className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>

              {/* Repository URL */}
              <div>
                <label
                  htmlFor="repository-url"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  GitHub Repository URL
                </label>

                <input
                  id="repository-url"
                  type="url"
                  value={repositoryUrl}
                  onChange={(event) =>
                    setRepositoryUrl(event.target.value)
                  }
                  placeholder="https://github.com/username/repository"
                  maxLength={500}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10"
                />

                <p className="mt-1 text-xs leading-5 text-muted">
                  Optional. DepGuard currently supports scanning
                  public GitHub repositories.
                </p>
              </div>

              {/* Form Error */}
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2.5 text-sm text-danger"
                >
                  {formError}
                </div>
              )}

              {/* Modal Footer */}
              <div className="flex justify-end gap-3 border-t border-border pt-5">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !projectName.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingProject
                      ? "Save Changes"
                      : "Create Project"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div
          role="status"
          className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-muted"
        >
          Loading projects...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-surface p-6"
        >
          <div className="flex items-start gap-3">

            <AlertTriangle
              size={21}
              className="mt-0.5 shrink-0 text-danger"
            />

            <div className="flex-1">

              <h3 className="font-semibold text-foreground">
                Unable to load projects
              </h3>

              <p className="mt-2 text-sm text-muted">
                {error}
              </p>

              <button
                type="button"
                onClick={loadProjects}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary"
              >
                <RefreshCw size={15} />
                Try again
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Dashboard Content */}
      {!loading && !error && (
        <>

          {/* Summary Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              title="Total Projects"
              value={activeProjects.length}
              description="Active workspace projects"
              icon={FolderKanban}
              iconColor="text-primary"
            />

            <StatCard
              title="Total Scans"
              value={totalScans}
              description="Scans across all projects"
              icon={ScanSearch}
              iconColor="text-primary"
            />

            <StatCard
              title="Latest Findings"
              value={latestFindings}
              description="Findings from latest completed scans"
              icon={ShieldAlert}
              iconColor="text-danger"
              valueColor="text-danger"
            />

            <div className="rounded-xl border border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-muted">
                  Last Scanned
                </p>

                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-secondary text-primary">
                  <Clock size={20} strokeWidth={1.8} />
                </span>
              </div>

              <p className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
                {formatDate(latestScannedDate ?? null)}
              </p>

              <p className="mt-2 text-xs text-muted">
                Most recent project scan
              </p>

            </div>

          </div>

          {/* Partial Summary Warning */}
          {summaryErrors > 0 && (
            <div
              role="status"
              className="mt-6 rounded-xl border border-warning/30 bg-surface p-4"
            >
              <div className="flex items-start gap-3">

                <AlertTriangle
                  size={19}
                  className="mt-0.5 shrink-0 text-warning"
                />

                <p className="text-sm leading-6 text-muted">
                  Summary information for {summaryErrors} project(s)
                  could not be loaded. Some statistics may be incomplete.
                </p>

              </div>
            </div>
          )}

          {/* Search and Filters */}
          <section className="mt-8">

            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

              {/* Search */}
              <div className="relative w-full lg:max-w-md">

                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search projects..."
                  aria-label="Search projects"
                  className="w-full rounded-lg border border-border bg-surface py-2.5 pl-10 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/10"
                />

              </div>

              {/* Filters and Sorting */}
              <div className="flex flex-col gap-3 sm:flex-row">

                <select
                  value={filter}
                  onChange={(event) =>
                    setFilter(event.target.value as ProjectFilter)
                  }
                  aria-label="Filter projects"
                  className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                >
                  {filterOptions.map((option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  ))}
                </select>

                <select
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as ProjectSort)
                  }
                  aria-label="Sort projects"
                  className="rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                >
                  <option value="RECENTLY_SCANNED">
                    Recently Scanned
                  </option>

                  <option value="NAME">
                    Name A–Z
                  </option>

                  <option value="RECENTLY_CREATED">
                    Recently Created
                  </option>
                </select>

              </div>
            </div>

          </section>

          {/* Projects List */}
          <section className="mt-6">

            <div className="mb-4 flex items-center justify-between">

              <h2 className="text-base font-semibold text-foreground">
                Projects
              </h2>

              <p className="text-xs text-muted">
                {filteredProjects.length}{" "}
                {filteredProjects.length === 1
                  ? "project"
                  : "projects"}
              </p>

            </div>

            {filteredProjects.length === 0 ? (

              <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">

                {projects.length === 0 && filter !== "ARCHIVED" ? (
                  <>

                    <FolderOpen
                      size={32}
                      className="mx-auto text-muted"
                    />

                    <h3 className="mt-4 font-semibold text-foreground">
                      No projects yet
                    </h3>

                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                      Create your first project to organize dependency
                      scans and monitor its security over time.
                    </p>

                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                    >
                      <Plus size={16} />
                      Create Your First Project
                    </button>

                  </>
                ) : (
                  <>

                    <Search
                      size={30}
                      className="mx-auto text-muted"
                    />

                    <h3 className="mt-4 font-semibold text-foreground">
                      No matching projects
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                      {filter === "ARCHIVED"
                        ? "No archived projects found."
                        : "Try changing your search or filter."}
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setFilter("ALL");
                      }}
                      className="mt-4 text-sm font-medium text-primary hover:text-primary-hover"
                    >
                      Clear filters
                    </button>

                  </>
                )}

              </div>

            ) : (

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

                {filteredProjects.map((item) => (
                  <ProjectCard
                    key={item.project.id}
                    item={item}
                    onEdit={openEditModal}
                    onArchive={handleArchiveProject}
                    onRestore={handleRestoreProject}
                  />
                ))}

              </div>

            )}

          </section>

        </>
      )}

    </div>
  );
}
