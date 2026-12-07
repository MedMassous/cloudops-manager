
"use client";

import { useCallback, useEffect, useState } from "react";
import { Layers } from "lucide-react";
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

export default function EnvironmentsPage() {
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState("DEVELOPMENT");
  const [projectId, setProjectId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError("");

      const [environmentResult, projectResult] = await Promise.all([
        apiRequest<ApiResponse<Environment>>(
          "/api/environments?limit=100"
        ),
        apiRequest<ApiResponse<Project>>("/api/projects?limit=100"),
      ]);

      setEnvironments(environmentResult.data);
      setProjects(projectResult.data);
    } catch {
      setError("Could not load environments or projects. Please sign in again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openAddForm() {
    setEditingId(null);
    setName("");
    setType("DEVELOPMENT");
    setProjectId(projects[0]?.id || "");
    setFormOpen(true);
  }

  function openEditForm(environment: Environment) {
    setEditingId(environment.id);
    setName(environment.name);
    setType(environment.type);
    setProjectId(environment.projectId);
    setFormOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!projectId) {
      setError("Please select a project.");
      return;
    }

    try {
      setError("");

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
      setError("Could not save environment. Check your permissions or input.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-5 text-slate-900 md:p-8">
      <header className="mb-8">
        <p className="text-sm text-slate-500">
          CloudOps Manager / Environments
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
              <Layers size={24} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">Environments</h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage your project environments.
              </p>
            </div>
          </div>

          <button
            onClick={openAddForm}
            disabled={projects.length === 0}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Add Environment
          </button>
        </div>
      </header>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 className="text-xl font-bold">
              {editingId ? "Edit Environment" : "Add Environment"}
            </h2>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Environment name
              </label>
              <input
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="e.g. Production"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Environment type
              </label>
              <select
                value={type}
                onChange={(event) => setType(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="DEVELOPMENT">Development</option>
                <option value="STAGING">Staging</option>
                <option value="PRODUCTION">Production</option>
                <option value="TESTING">Testing</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Project
              </label>
              <select
                required
                value={projectId}
                onChange={(event) => setProjectId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Select a project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              >
                Save Environment
              </button>
            </div>
          </form>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="font-semibold">Environments overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            {environments.length} environments
          </p>
        </div>

        {loading ? (
          <p className="py-8 text-center text-slate-500">
            Loading environments...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="px-3 py-3 font-medium">Environment</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Project</th>
                  <th className="px-3 py-3 font-medium">Servers</th>
                  <th className="px-3 py-3 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {environments.map((environment) => (
                  <tr key={environment.id} className="border-b border-slate-100">
                    <td className="px-3 py-4 font-medium">
                      {environment.name}
                    </td>
                    <td className="px-3 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        {environment.type}
                      </span>
                    </td>
                    <td className="px-3 py-4 text-slate-600">
                      {environment.project?.name || "—"}
                    </td>
                    <td className="px-3 py-4">
                      {environment._count?.servers ?? 0}
                    </td>
                    <td className="px-3 py-4">
                      <button
                        onClick={() => openEditForm(environment)}
                        className="rounded-md px-3 py-1.5 text-blue-600 hover:bg-blue-50"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}

                {environments.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-8 text-center text-slate-500"
                    >
                      No environments yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="mt-5 text-xs text-slate-500">
        CloudOps Manager · Connected to backend API
      </p>
    </main>
  );
}
