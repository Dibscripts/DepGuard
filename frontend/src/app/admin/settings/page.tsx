"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/components/providers/theme-provider";

import {
  Settings2,
  UserRound,
  Palette,
  ScanSearch,
  Database,
  Info,
  Save,
  LoaderCircle,
  ArrowRight,
} from "lucide-react";

import {
  getSettings,
  updateSettings,
  getScanHistory,
} from "@/lib/api";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const hasLoaded = useRef(false);

  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceDescription, setWorkspaceDescription] = useState("");
  const [workspaceTheme, setWorkspaceTheme] = useState<"light" | "dark" | "system">("system");
  const [maxFileSize, setMaxFileSize] = useState("1");
  const [ecosystems, setEcosystems] = useState({ npm: true, pypi: true });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [totalScans, setTotalScans] = useState(0);
  const [loadingScans, setLoadingScans] = useState(true);
  const [dataError, setDataError] = useState("");

  async function loadScanCount() {
    try {
      setLoadingScans(true);
      setDataError("");
      const scans = await getScanHistory();
      setTotalScans(scans.length);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Unable to load scan history.");
    } finally {
      setLoadingScans(false);
    }
  }

  useEffect(() => {
    if (hasLoaded.current) return;
    hasLoaded.current = true;

    async function loadSettings() {
      try {
        setError("");
        const settings = await getSettings();
        setWorkspaceName(settings.workspace_name);
        setWorkspaceDescription(settings.workspace_description ?? "");
        setWorkspaceTheme(settings.theme);
        setMaxFileSize(String(settings.max_file_size_mb || 1));
        setEcosystems({ npm: settings.enable_npm, pypi: settings.enable_pypi });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load settings.");
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
    loadScanCount();
  }, []);

  async function handleSave() {
    if (!workspaceName.trim()) {
      setError("Workspace name cannot be empty.");
      setSuccess("");
      return;
    }

    const selectedSize = Number(maxFileSize);
    if (![1, 2, 5].includes(selectedSize)) {
      setError("Choose a supported upload size: 1 MB, 2 MB, or 5 MB.");
      setSuccess("");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const savedSettings = await updateSettings({
        workspace_name: workspaceName.trim(),
        workspace_description: workspaceDescription,
        theme: workspaceTheme,
        max_file_size_mb: selectedSize,
        enable_npm: ecosystems.npm,
        enable_pypi: ecosystems.pypi,
      });

      setWorkspaceName(savedSettings.workspace_name);
      setWorkspaceDescription(savedSettings.workspace_description ?? "");
      setWorkspaceTheme(savedSettings.theme);
      setMaxFileSize(String(savedSettings.max_file_size_mb));
      setEcosystems({ npm: savedSettings.enable_npm, pypi: savedSettings.enable_pypi });
      setSuccess("Settings saved successfully!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-muted">
          <LoaderCircle className="animate-spin" size={20} />
          <span className="text-sm">Loading settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <div className="mb-2 flex items-center gap-2 text-primary">
          <Settings2 size={20} />
          <span className="font-semibold">Configuration</span>
        </div>
        <h1 className="text-3xl font-bold text-foreground">Settings</h1>
        <p className="mt-2 text-sm text-muted">
          Manage your DepGuard workspace and application preferences.
        </p>
      </div>

      <section className="rounded-xl border border-border bg-surface p-6">
        <div className="mb-6 flex items-center gap-3">
          <UserRound className="text-primary" size={21} />
          <div>
            <h2 className="font-semibold text-foreground">General Settings</h2>
            <p className="text-sm text-muted">Configure your workspace information.</p>
          </div>
        </div>
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium">Workspace Name</label>
            <input
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              maxLength={100}
              className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Workspace Description</label>
            <textarea
              value={workspaceDescription}
              onChange={(e) => setWorkspaceDescription(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <div className="mb-6 flex items-center gap-3">
          <Palette className="text-primary" size={21} />
          <div>
            <h2 className="font-semibold text-foreground">Appearance</h2>
            <p className="text-sm text-muted">Choose the appearance for your account on this browser.</p>
          </div>
        </div>
        <div className="max-w-sm">
          <label className="mb-2 block text-sm font-medium">Theme</label>
          <select
            value={theme}
            onChange={(e) => {
              const value = e.target.value as "light" | "dark" | "system";
              setTheme(value);
            }}
            className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System Default</option>
          </select>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <div className="mb-6 flex items-center gap-3">
          <ScanSearch className="text-primary" size={21} />
          <div>
            <h2 className="font-semibold text-foreground">Scan Preferences</h2>
            <p className="text-sm text-muted">Configure dependency scanning preferences.</p>
          </div>
        </div>
        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium">Maximum Upload Size</label>
            <select
              value={maxFileSize}
              onChange={(e) => setMaxFileSize(e.target.value)}
              className="w-full max-w-sm rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="1">1 MB</option>
              <option value="2">2 MB</option>
              <option value="5">5 MB</option>
            </select>
            <p className="mt-2 text-xs text-muted">
              Maximum allowed size for an uploaded dependency manifest. The backend enforces this limit.
            </p>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium">Supported Ecosystems</p>
            <div className="space-y-3">
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={ecosystems.npm}
                  onChange={(e) => setEcosystems((prev) => ({ ...prev, npm: e.target.checked }))}
                  className="h-4 w-4 accent-primary"
                />
                npm (package.json)
              </label>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={ecosystems.pypi}
                  onChange={(e) => setEcosystems((prev) => ({ ...prev, pypi: e.target.checked }))}
                  className="h-4 w-4 accent-primary"
                />
                PyPI (requirements.txt)
              </label>
            </div>
            <p className="mt-2 text-xs text-muted">
              Ecosystem preferences are enforced by the backend scanner.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <div className="mb-6 flex items-center gap-3">
          <Database className="text-primary" size={21} />
          <div>
            <h2 className="font-semibold text-foreground">Data Management</h2>
            <p className="text-sm text-muted">Manage your stored scan records.</p>
          </div>
        </div>
        <div className="mb-6 rounded-lg border border-border bg-surface-secondary/30 p-4">
            <p className="text-sm text-muted">Active Scans</p>
          <p className="mt-2 text-2xl font-semibold text-foreground">
            {loadingScans ? <LoaderCircle size={20} className="animate-spin" /> : totalScans}
          </p>
          <p className="mt-1 text-xs text-muted">
              Active scan records, excluding items in trash.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-foreground">Controlled scan cleanup</h3>
          <p className="mt-2 text-sm leading-6 text-muted">
            Filter workspace scans by project, status, and date, move selected records to trash, restore them during the 30-day recovery period, or permanently delete a trashed scan with a separate confirmation.
          </p>
          <Link href="/admin/cleanup" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white">Open scan cleanup <ArrowRight size={16} /></Link>
        </div>
        {dataError && (
          <div role="alert" className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">
            {dataError}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-6">
        <div className="mb-4 flex items-center gap-3">
          <Info className="text-primary" size={21} />
          <div>
            <h2 className="font-semibold text-foreground">About DepGuard</h2>
            <p className="text-sm text-muted">Application information.</p>
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <p><span className="text-muted">Application:</span> DepGuard</p>
          <p><span className="text-muted">Version:</span> 1.0.0</p>
          <p><span className="text-muted">Frontend:</span> Next.js</p>
          <p><span className="text-muted">Backend:</span> FastAPI</p>
          <p><span className="text-muted">Database:</span> MariaDB</p>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-600">
          {success}
        </div>
      )}

      <div className="flex justify-end pb-6">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Save size={17} />}
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
