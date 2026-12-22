"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Boxes,
  CircleStop,
  FolderKanban,
  Layers,
  Package,
  Pencil,
  Plus,
  Rocket,
  Search,
  Server as ServerIcon,
  Trash2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import {
  canDeleteResources,
  canManageResources,
  getStoredUser,
  type UserRole,
} from "@/lib/auth";
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  EmptyState,
  ErrorBanner,
  INPUT_CLASS,
  LoadingState,
  Modal,
  PageContainer,
  PageHeader,
  ReadOnlyBadge,
  SELECT_CLASS,
  StatCard,
  StatusBadge,
} from "@/components/ui";

type Environment = {
  id: string;
  name: string;
  project: {
    name: string;
  };
};

type ServerRecord = {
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
  server: ServerRecord | null;
};

type ApiResponse<T> = {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [servers, setServers] = useState<ServerRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState<UserRole | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [name, setName] = useState("");
  const [version, setVersion] = useState("");
  const [environmentId, setEnvironmentId] = useState("");
  const [serverId, setServerId] = useState("");
  const [status, setStatus] = useState("RUNNING");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const canManage = canManageResources(role);
  const canDelete = canDeleteResources(role);

  const loadData = useCallback(async () => {
    try {
      const [applicationResult, environmentResult, serverResult] =
        await Promise.all([
          apiRequest<ApiResponse<Application>>("/api/applications?limit=100"),
          apiRequest<ApiResponse<Environment>>("/api/environments?limit=100"),
          apiRequest<ApiResponse<ServerRecord>>("/api/servers?limit=100"),
        ]);

      setError("");
      setApplications(applicationResult.data);
      setEnvironments(environmentResult.data);
      setServers(serverResult.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load application data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRole(getStoredUser()?.role ?? null);
    void loadData();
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

  const runningCount = applications.filter((a) => a.status === "RUNNING").length;
  const stoppedCount = applications.filter((a) => a.status === "STOPPED").length;
  const failedCount = applications.filter((a) => a.status === "FAILED").length;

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
        name: name.trim(),
        version: version.trim() || undefined,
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save application. Check the selected environment and server."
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete application. Check your permissions."
      );
    }
  }

  return (
    <PageContainer>
      <PageHeader
        icon={Boxes}
        title="Applications"
        description="Manage deployed applications, versions, and server assignments."
        badge={role && !canManage ? <ReadOnlyBadge /> : undefined}
        actions={
          canManage ? (
            <button
              type="button"
              onClick={openAddForm}
              disabled={environments.length === 0}
              className={BTN_PRIMARY}
            >
              <Plus size={17} />
              New application
            </button>
          ) : undefined
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total applications"
          value={loading ? "—" : applications.length}
          detail="Registered applications"
          icon={Package}
          iconClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Running"
          value={loading ? "—" : runningCount}
          detail="Running applications"
          icon={Activity}
          iconClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Stopped"
          value={loading ? "—" : stoppedCount}
          detail="Stopped applications"
          icon={CircleStop}
          iconClass="bg-slate-100 text-slate-600"
        />
        <StatCard
          label="Failed"
          value={loading ? "—" : failedCount}
          detail="Failed applications"
          icon={AlertCircle}
          iconClass="bg-rose-50 text-rose-600"
        />
      </section>

      <section className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              All applications
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
              {filteredApplications.length}{" "}
              {filteredApplications.length === 1
                ? "application"
                : "applications"}{" "}
              found
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search applications..."
                className={`${INPUT_CLASS} bg-slate-50 pl-10 focus:bg-white`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by application status"
              className={`${SELECT_CLASS} sm:w-44`}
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
          <LoadingState message="Loading applications..." />
        ) : filteredApplications.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title={
              search || statusFilter !== "ALL"
                ? "No matching applications"
                : "No applications yet"
            }
            description={
              search || statusFilter !== "ALL"
                ? "Try changing your search or status filter."
                : "Add your first application to start managing deployments."
            }
            action={
              !search &&
              statusFilter === "ALL" &&
              canManage &&
              environments.length > 0 ? (
                <button
                  type="button"
                  onClick={openAddForm}
                  className={BTN_PRIMARY}
                >
                  <Plus size={16} />
                  Create application
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
            {filteredApplications.map((application) => (
              <article
                key={application.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-blue-200 hover:shadow-md hover:shadow-slate-200/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Boxes size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-900">
                        {application.name}
                      </h3>
                      <div className="mt-0.5">
                        {application.version ? (
                          <span className="inline-flex rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                            v{application.version}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Version not specified
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <StatusBadge
                    status={
                      application.status === "UNKNOWN"
                        ? "UNKNOWN_APP"
                        : application.status
                    }
                  />
                </div>

                <div className="mt-4 space-y-2.5 text-sm">
                  <div className="flex items-center gap-2.5">
                    <FolderKanban
                      size={15}
                      className="shrink-0 text-slate-400"
                    />
                    <span className="text-slate-400">Project</span>
                    <span className="ml-auto truncate font-medium text-slate-800">
                      {application.environment?.project?.name || "—"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Layers size={15} className="shrink-0 text-slate-400" />
                    <span className="text-slate-400">Environment</span>
                    <span className="ml-auto truncate font-medium text-slate-800">
                      {application.environment?.name || "—"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <ServerIcon
                      size={15}
                      className="shrink-0 text-slate-400"
                    />
                    <span className="text-slate-400">Assigned server</span>
                    <span className="ml-auto truncate font-mono text-xs font-medium text-slate-700">
                      {application.server?.name || "Not assigned"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Rocket size={13} />
                    Application deployment
                  </div>

                  {(canManage || canDelete) && (
                    <div className="flex items-center gap-1">
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => openEditForm(application)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={13} />
                          Edit
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(application)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {formOpen && (
        <Modal
          title={editingId ? "Edit application" : "Create application"}
          subtitle={
            editingId
              ? "Update your application configuration."
              : "Register a new application deployment."
          }
          icon={Boxes}
          onClose={() => {
            setFormOpen(false);
            resetForm();
          }}
          disabled={saving}
        >
          <form onSubmit={handleSave}>
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Application name <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={INPUT_CLASS}
                  placeholder="e.g. Customer Portal"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Version
                </label>
                <input
                  maxLength={50}
                  value={version}
                  onChange={(event) => setVersion(event.target.value)}
                  className={`${INPUT_CLASS} font-mono`}
                  placeholder="e.g. 1.2.0"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Environment <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={environmentId}
                  onChange={(event) => {
                    setEnvironmentId(event.target.value);
                    setServerId("");
                  }}
                  className={SELECT_CLASS}
                >
                  <option value="">Select environment</option>
                  {environments.map((environment) => (
                    <option key={environment.id} value={environment.id}>
                      {environment.project?.name || "Project"} /{" "}
                      {environment.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Server (optional)
                </label>
                <select
                  value={serverId}
                  onChange={(event) => setServerId(event.target.value)}
                  disabled={!environmentId}
                  className={`${SELECT_CLASS} disabled:bg-slate-100`}
                >
                  <option value="">No server assigned</option>
                  {availableServers.map((server) => (
                    <option key={server.id} value={server.id}>
                      {server.name}
                    </option>
                  ))}
                </select>
                {environmentId && availableServers.length === 0 && (
                  <p className="mt-1.5 text-xs text-slate-400">
                    No servers are registered in this environment.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Application status
                </label>
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="RUNNING">Running</option>
                  <option value="STOPPED">Stopped</option>
                  <option value="FAILED">Failed</option>
                  <option value="UNKNOWN">Unknown</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                disabled={saving}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Create application"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PageContainer>
  );
}
