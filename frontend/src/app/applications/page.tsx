
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Boxes,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Server,
  FolderKanban,
  Layers,
  Package,
  Activity,
  CircleStop,
  AlertCircle,
  Code2,
  Rocket,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

type Environment = {
  id: string;
  name: string;
  project: {
    name: string;
  };
};

type Server = {
  id: string;
  name: string;
  environmentId: string;
};

type Application = {
  id: string;
  name: string;
  version: string | null;
  status: string;
  environmentId: string;
  serverId: string | null;
  environment: Environment;
  server: Server | null;
};

type ApiResponse<T> = {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

const statusStyles: Record<
  string,
  { color: string; bg: string; dot: string; label: string }
> = {
  RUNNING: {
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    dot: "bg-emerald-500",
    label: "Running",
  },
  STOPPED: {
    color: "text-slate-600",
    bg: "bg-slate-100",
    dot: "bg-slate-400",
    label: "Stopped",
  },
  FAILED: {
    color: "text-red-700",
    bg: "bg-red-50",
    dot: "bg-red-500",
    label: "Failed",
  },
  UNKNOWN: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    dot: "bg-amber-500",
    label: "Unknown",
  },
};

function getStatusStyle(status: string) {
  return (
    statusStyles[status] || {
      color: "text-slate-600",
      bg: "bg-slate-100",
      dot: "bg-slate-400",
      label: status,
    }
  );
}

function StatusBadge({ status }: { status: string }) {
  const style = getStatusStyle(status);

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${style.bg} ${style.color}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);

      setError("");
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [servers, setServers] = useState<Server[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [name, setName] = useState("");
  const [version, setVersion] = useState("");
  const [environmentId, setEnvironmentId] = useState("");
  const [serverId, setServerId] = useState("");
  const [status, setStatus] = useState("RUNNING");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [applicationResult, environmentResult, serverResult] =
        await Promise.all([
          apiRequest<ApiResponse<Application>>("/api/applications?limit=100"),
          apiRequest<ApiResponse<Environment>>("/api/environments?limit=100"),
          apiRequest<ApiResponse<Server>>("/api/servers?limit=100"),
        ]);

      setError("");

      setApplications(applicationResult.data);
      setEnvironments(environmentResult.data);
      setServers(serverResult.data);
    } catch {
      setError("Could not load application data. Please sign in again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const availableServers = servers.filter(
    (server) => server.environmentId === environmentId
  );

  const filteredApplications = useMemo(() => {
    const query = search.toLowerCase().trim();

    return applications.filter((application) => {
      const matchesSearch =
        !query ||
        application.name.toLowerCase().includes(query) ||
        (application.version || "").toLowerCase().includes(query) ||
        (application.environment?.name || "").toLowerCase().includes(query) ||
        (application.environment?.project?.name || "")
          .toLowerCase()
          .includes(query) ||
        (application.server?.name || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || application.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [applications, search, statusFilter]);

  const runningCount = applications.filter(
    (application) => application.status === "RUNNING"
  ).length;

  const stoppedCount = applications.filter(
    (application) => application.status === "STOPPED"
  ).length;

  const failedCount = applications.filter(
    (application) => application.status === "FAILED"
  ).length;

  function resetForm() {
    setName("");
    setVersion("");
    setEnvironmentId("");
    setServerId("");
    setStatus("RUNNING");
    setEditingId(null);
  }

  function openAddForm() {
    resetForm();
    setError("");
    setFormOpen(true);
  }

  function openEditForm(application: Application) {
    setEditingId(application.id);
    setName(application.name);
    setVersion(application.version || "");
    setEnvironmentId(application.environmentId);
    setServerId(application.serverId || "");
    setStatus(application.status);
    setError("");
    setFormOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const body = JSON.stringify({
        name,
        version: version || undefined,
        environmentId,
        serverId: serverId || null,
        status,
      });

      if (editingId) {
        await apiRequest(`/api/applications/${editingId}`, {
          method: "PATCH",
          body,
        });
      } else {
        await apiRequest("/api/applications", {
          method: "POST",
          body,
        });
      }

      setFormOpen(false);
      resetForm();
      await loadData();
    } catch {
      setError(
        "Could not save application. Check the selected environment and server."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(application: Application) {
    if (!window.confirm(`Delete ${application.name}?`)) return;

    try {
      setError("");
      await apiRequest(`/api/applications/${application.id}`, {
        method: "DELETE",
      });
      await loadData();
    } catch {
      setError("Could not delete application. Check your permissions.");
    }
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] p-5 text-slate-900 md:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="mb-5 flex items-center gap-2 text-sm text-slate-400">
          <span>Workspace</span>
          <span>/</span>
          <span className="font-medium text-slate-600">Applications</span>
        </div>

        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-blue-50 p-3 text-blue-600">
              <Boxes size={25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Applications
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage deployed applications, versions, and assignments.
              </p>
            </div>
          </div>

          <button
            onClick={openAddForm}
            disabled={environments.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            New application
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={17} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Total applications
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : applications.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Registered applications
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Package size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Running
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : runningCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Running applications
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Activity size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Stopped
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : stoppedCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Stopped applications
              </p>
            </div>
            <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <CircleStop size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Failed
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : failedCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Failed applications
              </p>
            </div>
            <div className="rounded-xl bg-red-50 p-3 text-red-600">
              <AlertCircle size={22} />
            </div>
          </div>
        </div>
      </section>

      {/* Application list */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">
              All applications
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredApplications.length} applications found
            </p>
          </div>

          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search applications, projects, servers..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
            >
              <option value="ALL">All statuses</option>
              <option value="RUNNING">Running</option>
              <option value="STOPPED">Stopped</option>
              <option value="FAILED">Failed</option>
              <option value="UNKNOWN">Unknown</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
            <p className="text-sm text-slate-500">
              Loading applications...
            </p>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="px-5 py-20 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Boxes size={26} />
            </div>
            <h3 className="font-semibold text-slate-800">
              {search || statusFilter !== "ALL"
                ? "No matching applications"
                : "No applications yet"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
              {search || statusFilter !== "ALL"
                ? "Try changing your search or status filter."
                : "Add your first application to start managing deployments."}
            </p>
            {!search && statusFilter === "ALL" && environments.length > 0 && (
              <button
                onClick={openAddForm}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={17} />
                Create application
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
            {filteredApplications.map((application) => (
              <article
                key={application.id}
                className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md hover:shadow-slate-200/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Boxes size={21} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-900">
                        {application.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {application.version
                          ? `Version ${application.version}`
                          : "Version not specified"}
                      </p>
                    </div>
                  </div>

                  <StatusBadge status={application.status} />
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <FolderKanban
                      size={16}
                      className="shrink-0 text-slate-400"
                    />
                    <span className="text-slate-400">Project</span>
                    <span className="ml-auto truncate font-medium text-slate-700">
                      {application.environment?.project?.name || "—"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-sm">
                    <Layers size={16} className="shrink-0 text-slate-400" />
                    <span className="text-slate-400">Environment</span>
                    <span className="ml-auto truncate font-medium text-slate-700">
                      {application.environment?.name || "—"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-sm">
                    <Server size={16} className="shrink-0 text-slate-400" />
                    <span className="text-slate-400">Assigned server</span>
                    <span className="ml-auto truncate font-medium text-slate-700">
                      {application.server?.name || "Not assigned"}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Rocket size={14} />
                    Application deployment
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditForm(application)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(application)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="mt-5 text-xs text-slate-400">
        CloudOps Manager · Connected to backend API
      </p>

      {/* Create / Edit modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit application" : "Create application"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {editingId
                    ? "Update your application configuration."
                    : "Register a new application deployment."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Application name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={inputClass}
                  placeholder="e.g. Customer Portal"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Version
                </label>
                <input
                  maxLength={50}
                  value={version}
                  onChange={(event) => setVersion(event.target.value)}
                  className={inputClass}
                  placeholder="e.g. 1.2.0"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Environment <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={environmentId}
                  onChange={(event) => {
                    setEnvironmentId(event.target.value);
                    setServerId("");
                  }}
                  className={inputClass}
                >
                  <option value="">Select environment</option>
                  {environments.map((environment) => (
                    <option key={environment.id} value={environment.id}>
                      {environment.project?.name || "Project"} / {environment.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Server (optional)
                </label>
                <select
                  value={serverId}
                  onChange={(event) => setServerId(event.target.value)}
                  disabled={!environmentId}
                  className={`${inputClass} disabled:bg-slate-100`}
                >
                  <option value="">No server assigned</option>
                  {availableServers.map((server) => (
                    <option key={server.id} value={server.id}>
                      {server.name}
                    </option>
                  ))}
                </select>
                {environmentId && availableServers.length === 0 && (
                  <p className="mt-2 text-xs text-slate-400">
                    No servers are registered in this environment.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Application status
                </label>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className={inputClass}
                >
                  <option value="RUNNING">Running</option>
                  <option value="STOPPED">Stopped</option>
                  <option value="FAILED">Failed</option>
                  <option value="UNKNOWN">Unknown</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Create application"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
