
"use client";

import { useCallback, useEffect, useState } from "react";
import { Boxes } from "lucide-react";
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

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [servers, setServers] = useState<Server[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [version, setVersion] = useState("");
  const [environmentId, setEnvironmentId] = useState("");
  const [serverId, setServerId] = useState("");
  const [status, setStatus] = useState("RUNNING");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError("");

      const [applicationResult, environmentResult, serverResult] =
        await Promise.all([
          apiRequest<ApiResponse<Application>>("/api/applications?limit=100"),
          apiRequest<ApiResponse<Environment>>("/api/environments?limit=100"),
          apiRequest<ApiResponse<Server>>("/api/servers?limit=100"),
        ]);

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
    (server) => server.environmentId === environmentId,
  );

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
    setFormOpen(true);
  }

  function openEditForm(application: Application) {
    setEditingId(application.id);
    setName(application.name);
    setVersion(application.version || "");
    setEnvironmentId(application.environmentId);
    setServerId(application.serverId || "");
    setStatus(application.status);
    setFormOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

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
      setError("Could not save application. Check the selected environment and server.");
    }
  }

  async function handleDelete(application: Application) {
    if (!window.confirm(`Delete ${application.name}?`)) return;

    try {
      await apiRequest(`/api/applications/${application.id}`, {
        method: "DELETE",
      });
      await loadData();
    } catch {
      setError("Could not delete application. Check your permissions.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-5 text-slate-900 md:p-8">
      <header className="mb-8">
        <p className="text-sm text-slate-500">
          CloudOps Manager / Applications
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
              <Boxes size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Applications</h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage deployed applications and versions.
              </p>
            </div>
          </div>

          <button
            onClick={openAddForm}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Add Application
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
              {editingId ? "Edit Application" : "Add Application"}
            </h2>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Application name
              </label>
              <input
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="Customer Portal"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Version
              </label>
              <input
                maxLength={50}
                value={version}
                onChange={(event) => setVersion(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                placeholder="1.2.0"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Environment
              </label>
              <select
                required
                value={environmentId}
                onChange={(event) => {
                  setEnvironmentId(event.target.value);
                  setServerId("");
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Select environment</option>
                {environments.map((environment) => (
                  <option key={environment.id} value={environment.id}>
                    {environment.project.name} / {environment.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Server (optional)
              </label>
              <select
                value={serverId}
                onChange={(event) => setServerId(event.target.value)}
                disabled={!environmentId}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 disabled:bg-slate-100"
              >
                <option value="">No server assigned</option>
                {availableServers.map((server) => (
                  <option key={server.id} value={server.id}>
                    {server.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Status
              </label>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="RUNNING">Running</option>
                <option value="STOPPED">Stopped</option>
                <option value="FAILED">Failed</option>
                <option value="UNKNOWN">Unknown</option>
              </select>
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                className="rounded-lg border border-slate-300 px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              >
                Save Application
              </button>
            </div>
          </form>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="font-semibold">Applications overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            {applications.length} applications
          </p>
        </div>

        {loading ? (
          <p className="py-8 text-center text-slate-500">
            Loading applications...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="px-3 py-3 font-medium">Application</th>
                  <th className="px-3 py-3 font-medium">Version</th>
                  <th className="px-3 py-3 font-medium">Project</th>
                  <th className="px-3 py-3 font-medium">Environment</th>
                  <th className="px-3 py-3 font-medium">Server</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id} className="border-b border-slate-100">
                    <td className="px-3 py-4 font-medium">
                      {application.name}
                    </td>
                    <td className="px-3 py-4 text-slate-600">
                      {application.version || "—"}
                    </td>
                    <td className="px-3 py-4 text-slate-600">
                      {application.environment.project.name}
                    </td>
                    <td className="px-3 py-4 text-slate-600">
                      {application.environment.name}
                    </td>
                    <td className="px-3 py-4 text-slate-600">
                      {application.server?.name || "—"}
                    </td>
                    <td className="px-3 py-4">
                      {application.status}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4">
                      <button
                        onClick={() => openEditForm(application)}
                        className="mr-2 rounded-md px-3 py-1.5 text-blue-600 hover:bg-blue-50"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(application)}
                        className="rounded-md px-3 py-1.5 text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}

                {applications.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-3 py-8 text-center text-slate-500"
                    >
                      No applications yet.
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
