"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  FolderKanban,
  Layers3,
  Pencil,
  Plus,
  Search,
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
  StatCard,
} from "@/components/ui";

type Project = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

type ProjectsResponse = {
  data: Project[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
};

function formatDate(date: string) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const canManage = canManageResources(role);
  const canDelete = canDeleteResources(role);

  const loadProjects = useCallback(async () => {
    try {
      const result = await apiRequest<ProjectsResponse>(
        "/api/projects?limit=100"
      );
      setError("");
      setProjects(result.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load projects."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRole(getStoredUser()?.role ?? null);
    void loadProjects();
  }, [loadProjects]);

  const filteredProjects = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return projects;
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(query) ||
        (project.description || "").toLowerCase().includes(query)
    );
  }, [projects, search]);

  const latestCreatedDate = useMemo(() => {
    if (projects.length === 0) return "—";
    const sorted = [...projects].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return formatDate(sorted[0].createdAt);
  }, [projects]);

  function openAddForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setError("");
    setFormOpen(true);
  }

  function openEditForm(project: Project) {
    setEditingId(project.id);
    setName(project.name);
    setDescription(project.description || "");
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
        description: description.trim() || undefined,
      });

      if (editingId) {
        await apiRequest(`/api/projects/${editingId}`, {
          method: "PATCH",
          body,
        });
      } else {
        await apiRequest("/api/projects", {
          method: "POST",
          body,
        });
      }

      setFormOpen(false);
      setEditingId(null);
      await loadProjects();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save project."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project: Project) {
    if (!window.confirm(`Delete ${project.name}?`)) return;

    try {
      setError("");
      await apiRequest(`/api/projects/${project.id}`, { method: "DELETE" });
      await loadProjects();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete project. Check your permissions."
      );
    }
  }

  return (
    <PageContainer>
      <PageHeader
        icon={FolderKanban}
        title="Projects"
        description="Organize and manage your infrastructure projects."
        badge={role && !canManage ? <ReadOnlyBadge /> : undefined}
        actions={
          canManage ? (
            <button type="button" onClick={openAddForm} className={BTN_PRIMARY}>
              <Plus size={17} />
              New project
            </button>
          ) : undefined
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Total projects"
          value={loading ? "—" : projects.length}
          detail="Projects in your workspace"
          icon={Layers3}
          iconClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Recently created"
          value={loading ? "—" : latestCreatedDate}
          detail="Latest project creation date"
          icon={CalendarDays}
          iconClass="bg-indigo-50 text-indigo-600"
        />
      </section>

      <section className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">All projects</h2>
            <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
              {filteredProjects.length}{" "}
              {filteredProjects.length === 1 ? "project" : "projects"} found
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects..."
              className={`${INPUT_CLASS} bg-slate-50 pl-10 focus:bg-white`}
            />
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading projects..." />
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title={search ? "No matching projects" : "No projects yet"}
            description={
              search
                ? "Try another search term."
                : "Create your first project to start organizing your infrastructure."
            }
            action={
              !search && canManage ? (
                <button
                  type="button"
                  onClick={openAddForm}
                  className={BTN_PRIMARY}
                >
                  <Plus size={16} />
                  Create project
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="group rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-blue-200 hover:shadow-md hover:shadow-slate-200/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <FolderKanban size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-slate-900">
                        {project.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Infrastructure project
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-4 min-h-[42px] text-sm leading-6 text-slate-500">
                  {project.description || "No description provided."}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
                    <CalendarDays size={13} />
                    {formatDate(project.createdAt)}
                  </div>

                  {(canManage || canDelete) && (
                    <div className="flex items-center gap-1">
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => openEditForm(project)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={13} />
                          Edit
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(project)}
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
          title={editingId ? "Edit project" : "Create project"}
          subtitle={
            editingId
              ? "Update your project information."
              : "Add a new project to your workspace."
          }
          icon={FolderKanban}
          onClose={() => setFormOpen(false)}
          disabled={saving}
        >
          <form onSubmit={handleSave}>
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Project name <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={INPUT_CLASS}
                  placeholder="e.g. Cloud infrastructure"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className={`${INPUT_CLASS} resize-none`}
                  placeholder="Describe the purpose of this project..."
                  rows={4}
                />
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
                    : "Create project"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PageContainer>
  );
}
