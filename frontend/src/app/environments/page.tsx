"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Code2,
  FlaskConical,
  FolderKanban,
  Layers,
  Pencil,
  Plus,
  Rocket,
  Search,
  Server,
  TestTube2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { canManageResources, getStoredUser, type UserRole } from "@/lib/auth";
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  EmptyState,
  EnvironmentTypeBadge,
  ErrorBanner,
  INPUT_CLASS,
  LoadingState,
  Modal,
  PageContainer,
  PageHeader,
  ReadOnlyBadge,
  SELECT_CLASS,
  StatCard,
} from "@/components/ui";

type Project = {
  id: string;
  name: string;
};

type Environment = {
  id: string;
  name: string;
  type: string;
  projectId: string;
  project: Project;
  _count?: {
    servers: number;
  };
};

type ApiResponse<T> = {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
};

const envIcons: Record<string, { color: string; bg: string; icon: typeof Code2 }> = {
  DEVELOPMENT: { color: "text-blue-600", bg: "bg-blue-50", icon: Code2 },
  STAGING: { color: "text-amber-600", bg: "bg-amber-50", icon: FlaskConical },
  PRODUCTION: { color: "text-emerald-600", bg: "bg-emerald-50", icon: Rocket },
  TESTING: { color: "text-violet-600", bg: "bg-violet-50", icon: TestTube2 },
};

export default function EnvironmentsPage() {
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [role, setRole] = useState<UserRole | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState("DEVELOPMENT");
  const [projectId, setProjectId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const canManage = canManageResources(role);

  const loadData = useCallback(async () => {
    try {
      const [environmentResult, projectResult] = await Promise.all([
        apiRequest<ApiResponse<Environment>>("/api/environments?limit=100"),
        apiRequest<ApiResponse<Project>>("/api/projects?limit=100"),
      ]);

      setError("");
      setEnvironments(environmentResult.data);
      setProjects(projectResult.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load environments or projects."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRole(getStoredUser()?.role ?? null);
    void loadData();
  }, [loadData]);

  const filteredEnvironments = useMemo(() => {
    const query = search.toLowerCase().trim();
    return environments.filter((environment) => {
      const matchesSearch =
        !query ||
        environment.name.toLowerCase().includes(query) ||
        environment.type.toLowerCase().includes(query) ||
        (environment.project?.name || "").toLowerCase().includes(query);
      const matchesType =
        typeFilter === "ALL" || environment.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [environments, search, typeFilter]);

  const totalServers = environments.reduce(
    (sum, env) => sum + (env._count?.servers ?? 0),
    0
  );
  const productionCount = environments.filter(
    (env) => env.type === "PRODUCTION"
  ).length;
  const developmentCount = environments.filter(
    (env) => env.type === "DEVELOPMENT"
  ).length;

  function openAddForm() {
    setEditingId(null);
    setName("");
    setType("DEVELOPMENT");
    setProjectId(projects[0]?.id || "");
    setError("");
    setFormOpen(true);
  }

  function openEditForm(environment: Environment) {
    setEditingId(environment.id);
    setName(environment.name);
    setType(environment.type);
    setProjectId(environment.projectId);
    setError("");
    setFormOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!projectId) {
      setError("Please select a project.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const body = JSON.stringify({ name: name.trim(), type, projectId });

      if (editingId) {
        await apiRequest(`/api/environments/${editingId}`, {
          method: "PATCH",
          body,
        });
      } else {
        await apiRequest("/api/environments", {
          method: "POST",
          body,
        });
      }

      setFormOpen(false);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save environment."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        icon={Layers}
        title="Environments"
        description="Manage development, staging, testing, and production environments."
        iconClass="bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/10"
        badge={role && !canManage ? <ReadOnlyBadge /> : undefined}
        actions={
          canManage ? (
            <button
              type="button"
              onClick={openAddForm}
              disabled={projects.length === 0}
              className={BTN_PRIMARY}
            >
              <Plus size={17} />
              New environment
            </button>
          ) : undefined
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total environments"
          value={loading ? "—" : environments.length}
          detail="Across all projects"
          icon={Layers}
          iconClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Production"
          value={loading ? "—" : productionCount}
          detail="Production environments"
          icon={Rocket}
          iconClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Development"
          value={loading ? "—" : developmentCount}
          detail="Development environments"
          icon={Code2}
          iconClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          label="Connected servers"
          value={loading ? "—" : totalServers}
          detail="Across all environments"
          icon={Server}
          iconClass="bg-violet-50 text-violet-600"
        />
      </section>

      <section className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              All environments
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
              {filteredEnvironments.length}{" "}
              {filteredEnvironments.length === 1
                ? "environment"
                : "environments"}{" "}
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
                placeholder="Search environments..."
                className={`${INPUT_CLASS} bg-slate-50 pl-10 focus:bg-white`}
              />
            </div>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              aria-label="Filter by environment type"
              className={`${SELECT_CLASS} sm:w-44`}
            >
              <option value="ALL">All types</option>
              <option value="DEVELOPMENT">Development</option>
              <option value="STAGING">Staging</option>
              <option value="PRODUCTION">Production</option>
              <option value="TESTING">Testing</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading environments..." />
        ) : filteredEnvironments.length === 0 ? (
          <EmptyState
            icon={Layers}
            title={
              search || typeFilter !== "ALL"
                ? "No matching environments"
                : "No environments yet"
            }
            description={
              search || typeFilter !== "ALL"
                ? "Try changing your search or filter."
                : "Create an environment to organize your project's infrastructure."
            }
            action={
              !search &&
              typeFilter === "ALL" &&
              canManage &&
              projects.length > 0 ? (
                <button
                  type="button"
                  onClick={openAddForm}
                  className={BTN_PRIMARY}
                >
                  <Plus size={16} />
                  Create environment
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
            {filteredEnvironments.map((environment) => {
              const iconStyle = envIcons[environment.type] || {
                color: "text-slate-600",
                bg: "bg-slate-100",
                icon: Layers,
              };
              const TypeIcon = iconStyle.icon;

              return (
                <article
                  key={environment.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-blue-200 hover:shadow-md hover:shadow-slate-200/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle.bg} ${iconStyle.color}`}
                      >
                        <TypeIcon size={20} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-900">
                          {environment.name}
                        </h3>
                        <p className="text-xs text-slate-400">
                          Project environment
                        </p>
                      </div>
                    </div>

                    <EnvironmentTypeBadge type={environment.type} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50/80 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <FolderKanban size={13} />
                        Project
                      </div>
                      <p className="mt-1.5 truncate text-sm font-semibold text-slate-800">
                        {environment.project?.name || "—"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50/80 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Server size={13} />
                        Servers
                      </div>
                      <p className="mt-1.5 font-mono text-sm font-semibold text-slate-800 tabular-nums">
                        {environment._count?.servers ?? 0}
                      </p>
                    </div>
                  </div>

                  {canManage && (
                    <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(environment)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Pencil size={13} />
                        Edit
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {formOpen && (
        <Modal
          title={editingId ? "Edit environment" : "Create environment"}
          subtitle={
            editingId
              ? "Update your environment configuration."
              : "Add a new environment to a project."
          }
          icon={Layers}
          onClose={() => setFormOpen(false)}
          disabled={saving}
        >
          <form onSubmit={handleSave}>
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Environment name <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={INPUT_CLASS}
                  placeholder="e.g. Production"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Environment type
                </label>
                <select
                  value={type}
                  onChange={(event) => setType(event.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="DEVELOPMENT">Development</option>
                  <option value="STAGING">Staging</option>
                  <option value="PRODUCTION">Production</option>
                  <option value="TESTING">Testing</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Project <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">Select a project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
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
                    : "Create environment"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PageContainer>
  );
}
