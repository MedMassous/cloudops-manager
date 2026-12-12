
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Layers,
  Plus,
  Search,
  Pencil,
  X,
  CalendarDays,
  Server,
  FolderKanban,
  Code2,
  FlaskConical,
  Rocket,
  TestTube2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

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

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

const environmentStyles: Record<
  string,
  { color: string; bg: string; icon: typeof Code2; label: string }
> = {
  DEVELOPMENT: {
    color: "text-blue-700",
    bg: "bg-blue-50",
    icon: Code2,
    label: "Development",
  },
  STAGING: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    icon: FlaskConical,
    label: "Staging",
  },
  PRODUCTION: {
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    icon: Rocket,
    label: "Production",
  },
  TESTING: {
    color: "text-violet-700",
    bg: "bg-violet-50",
    icon: TestTube2,
    label: "Testing",
  },
};

function getEnvironmentStyle(type: string) {
  return (
    environmentStyles[type] || {
      color: "text-slate-700",
      bg: "bg-slate-100",
      icon: Layers,
      label: type,
    }
  );
}

export default function EnvironmentsPage() {
  const [environments, setEnvironments] = useState<Environment[]>([]);

      setError("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [name, setName] = useState("");
  const [type, setType] = useState("DEVELOPMENT");
  const [projectId, setProjectId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [environmentResult, projectResult] = await Promise.all([
        apiRequest<ApiResponse<Environment>>(
          "/api/environments?limit=100"
        ),
        apiRequest<ApiResponse<Project>>("/api/projects?limit=100"),
      ]);

      setError("");

      setEnvironments(environmentResult.data);
      setProjects(projectResult.data);
    } catch {
      setError(
        "Could not load environments or projects. Please sign in again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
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
    (sum, environment) => sum + (environment._count?.servers ?? 0),
    0
  );

  const productionCount = environments.filter(
    (environment) => environment.type === "PRODUCTION"
  ).length;

  const developmentCount = environments.filter(
    (environment) => environment.type === "DEVELOPMENT"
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
      const body = JSON.stringify({
        name,
        type,
        projectId,
      });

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
    } catch {
      setError(
        "Could not save environment. Check your permissions or input."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] p-5 text-slate-900 md:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="mb-5 flex items-center gap-2 text-sm text-slate-400">
          <span>Workspace</span>
          <span>/</span>
          <span className="font-medium text-slate-600">
            Environments
          </span>
        </div>

        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-blue-50 p-3 text-blue-600">
              <Layers size={25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Environments
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage development, staging, testing, and production environments.
              </p>
            </div>
          </div>

          <button
            onClick={openAddForm}
            disabled={projects.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            New environment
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
                Total environments
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : environments.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Across all projects
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Layers size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Production
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : productionCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Production environments
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Rocket size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Development
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : developmentCount}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Development environments
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Code2 size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Connected servers
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {loading ? "—" : totalServers}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Across all environments
              </p>
            </div>
            <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
              <Server size={22} />
            </div>
          </div>
        </div>
      </section>

      {/* Environment list */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">
              All environments
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredEnvironments.length} environments found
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
                placeholder="Search environments or projects..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 outline-none focus:border-blue-400"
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
          <div className="py-20 text-center">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
            <p className="text-sm text-slate-500">
              Loading environments...
            </p>
          </div>
        ) : filteredEnvironments.length === 0 ? (
          <div className="px-5 py-20 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Layers size={26} />
            </div>
            <h3 className="font-semibold text-slate-800">
              {search || typeFilter !== "ALL"
                ? "No matching environments"
                : "No environments yet"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">
              {search || typeFilter !== "ALL"
                ? "Try changing your search or filter."
                : "Create an environment to organize your project's infrastructure."}
            </p>
            {!search && typeFilter === "ALL" && projects.length > 0 && (
              <button
                onClick={openAddForm}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={17} />
                Create environment
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
            {filteredEnvironments.map((environment) => {
              const style = getEnvironmentStyle(environment.type);
              const TypeIcon = style.icon;

              return (
                <article
                  key={environment.id}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md hover:shadow-slate-200/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.bg} ${style.color}`}
                      >
                        <TypeIcon size={21} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-900">
                          {environment.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Environment
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${style.bg} ${style.color}`}
                    >
                      {style.label}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <FolderKanban size={14} />
                        Project
                      </div>
                      <p className="mt-2 truncate text-sm font-semibold text-slate-700">
                        {environment.project?.name || "—"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Server size={14} />
                        Servers
                      </div>
                      <p className="mt-2 text-sm font-semibold text-slate-700">
                        {environment._count?.servers ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <CalendarDays size={14} />
                      Project environment
                    </div>

                    <button
                      onClick={() => openEditForm(environment)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="mt-5 text-xs text-slate-400">
        CloudOps Manager · Connected to backend API
      </p>

      {/* Create / Edit modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit environment" : "Create environment"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {editingId
                    ? "Update your environment configuration."
                    : "Add a new environment to a project."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Environment name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={inputClass}
                  placeholder="e.g. Production"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Environment type
                </label>
                <select
                  value={type}
                  onChange={(event) => setType(event.target.value)}
                  className={inputClass}
                >
                  <option value="DEVELOPMENT">Development</option>
                  <option value="STAGING">Staging</option>
                  <option value="PRODUCTION">Production</option>
                  <option value="TESTING">Testing</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Project <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                  className={inputClass}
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

            <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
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
                    : "Create environment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
