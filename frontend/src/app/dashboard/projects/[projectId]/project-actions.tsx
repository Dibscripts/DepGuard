
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Pencil,
  Archive,
  RotateCcw,
  Trash2,
  X,
  Loader2,
  AlertTriangle,
} from "lucide-react";

import {
  updateProject,
  archiveProject,
  restoreProject,
  deleteProject,
  type Project,
  type ProjectUpdate,
} from "@/lib/api";

interface ProjectActionsProps {
  project: Project;
  onUpdated: () => Promise<void>;
}

export default function ProjectActions({
  project,
  onUpdated,
}: ProjectActionsProps) {
  const router = useRouter();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(
    project.description ?? ""
  );
  const [repositoryUrl, setRepositoryUrl] = useState(
    project.repository_url ?? ""
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const openEditModal = () => {
    setName(project.name);
    setDescription(project.description ?? "");
    setRepositoryUrl(project.repository_url ?? "");
    setError(null);
    setModalOpen(true);
  };

  const handleUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanName = name.trim();
    const cleanDescription = description.trim();
    const cleanUrl = repositoryUrl.trim();

    if (!cleanName) {
      setError("Project name is required.");
      return;
    }

    if (
      cleanUrl &&
      !/^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/.test(cleanUrl)
    ) {
      setError("Enter a valid GitHub repository URL.");
      return;
    }

    const payload: ProjectUpdate = {
      name: cleanName,
      description: cleanDescription || null,
      repository_url: cleanUrl || null,
    };

    try {
      setSaving(true);
      setError(null);

      await updateProject(project.id, payload);
      await onUpdated();

      setModalOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update project."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveRestore = async () => {
    const action = project.is_archived ? "restore" : "archive";

    const confirmed = window.confirm(
      action === "archive"
        ? `Archive "${project.name}"? Its scan history will be preserved.`
        : `Restore "${project.name}"?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      if (action === "archive") {
        await archiveProject(project.id);
      } else {
        await restoreProject(project.id);
      }

      await onUpdated();
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : `Unable to ${action} project.`
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Permanently delete "${project.name}"? This action cannot be undone. Associated scan records will no longer belong to this project.`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      await deleteProject(project.id);

      router.push("/dashboard/projects");
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Unable to delete project."
      );

      setActionLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={openEditModal}
          disabled={project.is_archived || actionLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Pencil size={15} />
          Edit
        </button>

        <button
          type="button"
          onClick={handleArchiveRestore}
          disabled={actionLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-secondary disabled:opacity-50"
        >
          {actionLoading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : project.is_archived ? (
            <RotateCcw size={15} />
          ) : (
            <Archive size={15} />
          )}

          {project.is_archived ? "Restore" : "Archive"}
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={actionLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-danger/30 px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger/5 disabled:opacity-50"
        >
          <Trash2 size={15} />
          Delete
        </button>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              setModalOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-project-heading"
            className="w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-xl"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="edit-project-heading"
                  className="text-xl font-semibold text-foreground"
                >
                  Edit Project
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Update your project information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                aria-label="Close edit project dialog"
                className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-secondary hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-5">
              <div>
                <label
                  htmlFor="project-name"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  Project Name *
                </label>

                <input
                  id="project-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={255}
                  required
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>

              <div>
                <label
                  htmlFor="project-description"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  Description
                </label>

                <textarea
                  id="project-description"
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  rows={3}
                  maxLength={1000}
                  placeholder="Describe your project..."
                  className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>

              <div>
                <label
                  htmlFor="project-repository"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  GitHub Repository URL
                </label>

                <input
                  id="project-repository"
                  type="url"
                  value={repositoryUrl}
                  onChange={(event) =>
                    setRepositoryUrl(event.target.value)
                  }
                  placeholder="https://github.com/username/repository"
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
                >
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-border pt-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-surface-secondary disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <Loader2 size={15} className="animate-spin" />
                  )}

                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
