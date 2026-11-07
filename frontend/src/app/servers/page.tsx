
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Server,
  Search,
  Plus,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

type ServerStatus = "ONLINE" | "DEGRADED" | "OFFLINE" | "UNKNOWN";

type Environment = {
  id: string;
  name: string;
  type: string;
  project: {
    id: string;
    name: string;
  };
};

type ServerRecord = {
  id: string;
  environmentId: string;
  name: string;
  provider: string;
  region: string;
  hostname: string | null;
  ipAddress: string | null;
  operatingSystem: string | null;
  cpuCores: number;
  ramGb: number;
  storageGb: number;
  status: ServerStatus;
  environment: Environment;
  createdAt: string;
  updatedAt: string;
};

type ApiResponse<T> = {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
};

const statusOptions: {
  value: ServerStatus;
  label: string;
}[] = [
  { value: "ONLINE", label: "Online" },
  { value: "DEGRADED", label: "Degraded" },
  { value: "OFFLINE", label: "Offline" },
  { value: "UNKNOWN", label: "Unknown" },
];

const statusStyles: Record<ServerStatus, string> = {
  ONLINE: "bg-emerald-100 text-emerald-700",
  DEGRADED: "bg-amber-100 text-amber-700",
  OFFLINE: "bg-red-100 text-red-700",
  UNKNOWN: "bg-slate-100 text-slate-600",
};

export default function ServersPage() {
  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [environmentId, setEnvironmentId] = useState("");
  const [name, setName] = useState("");
  const [provider, setProvider] = useState("AWS");
  const [region, setRegion] = useState("");
  const [hostname, setHostname] = useState("");
  const [ipAddress, setIpAddress] = useState("");
  const [operatingSystem, setOperatingSystem] = useState("");
  const [cpuCores, setCpuCores] = useState("2");
  const [ramGb, setRamGb] = useState("4");
  const [storageGb, setStorageGb] = useState("40");
  const [status, setStatus] = useState<ServerStatus>("ONLINE");

  const loadData = useCallback(async () => {
    try {
      setError("");

      const [serverResult, environmentResult] = await Promise.all([
        apiRequest<ApiResponse<ServerRecord>>("/api/servers?limit=100"),
        apiRequest<ApiResponse<Environment>>("/api/environments?limit=100"),
      ]);

      setServers(serverResult.data);
      setEnvironments(environmentResult.data);
    } catch {
      setError("Could not load servers or environments. Please sign in again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredServers = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return servers;

    return servers.filter((server) =>
      [
        server.name,
        server.ipAddress || "",
        server.provider,
        server.region,
        server.operatingSystem || "",
        server.environment.name,
        server.environment.project.name,
      ].some((value) => value.toLowerCase().includes(term))
    );
  }, [servers, search]);

  function resetForm() {
    setEditingId(null);
    setEnvironmentId(environments[0]?.id || "");
    setName("");
    setProvider("AWS");
    setRegion("");
    setHostname("");
    setIpAddress("");
    setOperatingSystem("");
    setCpuCores("2");
    setRamGb("4");
    setStorageGb("40");
    setStatus("ONLINE");
  }

  function openAddForm() {
    if (environments.length === 0) {
      setError("Create an environment first before adding a server.");
      return;
    }

    setError("");
    resetForm();
    setFormOpen(true);
  }

  function openEditForm(server: ServerRecord) {
    setError("");
    setEditingId(server.id);
    setEnvironmentId(server.environmentId);
    setName(server.name);
    setProvider(server.provider);
    setRegion(server.region);
    setHostname(server.hostname || "");
    setIpAddress(server.ipAddress || "");
    setOperatingSystem(server.operatingSystem || "");
    setCpuCores(String(server.cpuCores));
    setRamGb(String(server.ramGb));
    setStorageGb(String(server.storageGb));
    setStatus(server.status);
    setFormOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!environmentId) {
      setError("Please select an environment.");
      return;
    }

    const body = {
      environmentId,
      name: name.trim(),
      provider: provider.trim(),
      region: region.trim(),
      hostname: hostname.trim() || undefined,
      ipAddress: ipAddress.trim() || undefined,
      operatingSystem: operatingSystem.trim() || undefined,
      cpuCores: Number(cpuCores),
      ramGb: Number(ramGb),
      storageGb: Number(storageGb),
      status,
    };

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await apiRequest(`/api/servers/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
      } else {
        await apiRequest("/api/servers", {
          method: "POST",
          body: JSON.stringify(body),
        });
      }

      setFormOpen(false);
      setEditingId(null);

      await loadData();
    } catch {
      setError("Could not save server. Check the information and permissions.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(server: ServerRecord) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${server.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await apiRequest(`/api/servers/${server.id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch {
      setError("Could not delete server. Check your Admin permissions.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-5 text-slate-900 md:p-8">
      <header className="mb-8">
        <p className="text-sm text-slate-500">
          CloudOps Manager / Servers
        </p>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
              <Server size={24} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">Servers</h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage cloud servers and virtual machines.
              </p>
            </div>
          </div>

          <button
            onClick={openAddForm}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={17} />
            Add Server
          </button>
        </div>
      </header>

      {error && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          <p>{error}</p>
          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <form
            onSubmit={handleSave}
            className="my-auto w-full max-w-2xl space-y-4 rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingId ? "Edit Server" : "Add Server"}
              </h2>

              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Environment
              </label>

              <select
                required
                value={environmentId}
                onChange={(event) => setEnvironmentId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Select an environment</option>

                {environments.map((environment) => (
                  <option key={environment.id} value={environment.id}>
                    {environment.project.name} / {environment.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Server name
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="web-server-01"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Provider
                </label>
                <input
                  required
                  value={provider}
                  onChange={(event) => setProvider(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="AWS"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Region
                </label>
                <input
                  required
                  value={region}
                  onChange={(event) => setRegion(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="eu-west-1"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  IP Address
                </label>
                <input
                  value={ipAddress}
                  onChange={(event) => setIpAddress(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="10.0.1.10"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Hostname
                </label>
                <input
                  value={hostname}
                  onChange={(event) => setHostname(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="server.example.com"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Operating system
                </label>
                <input
                  value={operatingSystem}
                  onChange={(event) => setOperatingSystem(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="Red Hat Enterprise Linux 9"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">Server capacity</p>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    CPU cores
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="256"
                    value={cpuCores}
                    onChange={(event) => setCpuCores(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    RAM (GB)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="4096"
                    value={ramGb}
                    onChange={(event) => setRamGb(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-500">
                    Storage (GB)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="100000"
                    value={storageGb}
                    onChange={(event) => setStorageGb(event.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Status
              </label>

              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as ServerStatus)
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={saving}
                className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Server"}
              </button>
            </div>
          </form>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">Servers overview</h2>
            <p className="mt-1 text-sm text-slate-500">
              {servers.length} registered servers
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search servers..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-slate-500">
            Loading servers...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="px-3 py-3 font-medium">Server</th>
                  <th className="px-3 py-3 font-medium">IP Address</th>
                  <th className="px-3 py-3 font-medium">Provider</th>
                  <th className="px-3 py-3 font-medium">Environment</th>
                  <th className="px-3 py-3 font-medium">Resources</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredServers.map((server) => (
                  <tr
                    key={server.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-3 py-4">
                      <p className="font-medium">{server.name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {server.operatingSystem || server.hostname || "—"}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-slate-600">
                      {server.ipAddress || "—"}
                    </td>

                    <td className="px-3 py-4">
                      <p>{server.provider}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {server.region}
                      </p>
                    </td>

                    <td className="px-3 py-4">
                      <p>{server.environment.name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {server.environment.project.name}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-slate-600">
                      <p>{server.cpuCores} vCPU</p>
                      <p>{server.ramGb} GB RAM</p>
                      <p>{server.storageGb} GB Storage</p>
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[server.status]}`}
                      >
                        {statusOptions.find(
                          (option) => option.value === server.status
                        )?.label || server.status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-4">
                      <button
                        onClick={() => openEditForm(server)}
                        className="mr-2 rounded-md px-3 py-1.5 text-blue-600 hover:bg-blue-50"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(server)}
                        className="rounded-md px-3 py-1.5 text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredServers.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-3 py-8 text-center text-slate-500"
                    >
                      {search
                        ? "No servers match your search."
                        : "No servers registered yet."}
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
