
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Cpu,
  HardDrive,
  Layers,
  MapPin,
  MemoryStick,
  Monitor,
  Pencil,
  Plus,
  Search,
  Server,
  Trash2,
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

const statusOptions: { value: ServerStatus; label: string }[] = [
  { value: "ONLINE", label: "Online" },
  { value: "DEGRADED", label: "Degraded" },
  { value: "OFFLINE", label: "Offline" },
  { value: "UNKNOWN", label: "Unknown" },
];

const statusStyles: Record<ServerStatus, string> = {
  ONLINE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  DEGRADED: "bg-amber-50 text-amber-700 ring-amber-600/20",
  OFFLINE: "bg-red-50 text-red-700 ring-red-600/20",
  UNKNOWN: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";

function StatusBadge({ status }: { status: ServerStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "ONLINE"
            ? "bg-emerald-500"
            : status === "DEGRADED"
              ? "bg-amber-500"
              : status === "OFFLINE"
                ? "bg-red-500"
                : "bg-slate-400"
        }`}
      />
      {statusOptions.find((option) => option.value === status)?.label ||
        status}
    </span>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  iconColor: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>
        <div className={`rounded-xl p-3 ${iconColor}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

export default function ServersPage() {
  const [servers, setServers] = useState<ServerRecord[]>([]);

      setError("");
  const [environments, setEnvironments] = useState<Environment[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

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
      const [serverResult, environmentResult] = await Promise.all([
        apiRequest<ApiResponse<ServerRecord>>("/api/servers?limit=100"),
        apiRequest<ApiResponse<Environment>>("/api/environments?limit=100"),
      ]);

      setError("");

      setServers(serverResult.data);
      setEnvironments(environmentResult.data);
    } catch {
      setError(
        "Could not load servers or environments. Please sign in again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo(
    () => ({
      total: servers.length,
      online: servers.filter((server) => server.status === "ONLINE").length,
      degraded: servers.filter((server) => server.status === "DEGRADED")
        .length,
      offline: servers.filter((server) => server.status === "OFFLINE").length,
    }),
    [servers]
  );

  const filteredServers = useMemo(() => {
    const term = search.toLowerCase().trim();

    return servers.filter((server) => {
      const matchesSearch =
        !term ||
        [
          server.name,
          server.ipAddress || "",
          server.provider,
          server.region,
          server.operatingSystem || "",
          server.environment.name,
          server.environment.project.name,
        ].some((value) => value.toLowerCase().includes(term));

      const matchesStatus =
        statusFilter === "ALL" || server.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [servers, search, statusFilter]);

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
    <main className="min-h-screen space-y-7 bg-slate-50 p-5 text-slate-900 md:p-8">
      {/* Page header */}
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
            <span>Infrastructure</span>
            <span>/</span>
            <span className="text-slate-600">Servers</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-2.5 text-white shadow-sm shadow-blue-600/20">
              <Server size={23} />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                Servers
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Manage and monitor your cloud infrastructure.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus size={17} />
          Add server
        </button>
      </header>

      {/* Error message */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertTriangle size={17} />
            <p>{error}</p>
          </div>
          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="rounded-md p-1 hover:bg-red-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Overview cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total servers"
          value={counts.total}
          description="Registered infrastructure"
          icon={Server}
          iconColor="bg-blue-50 text-blue-600"
        />
        <SummaryCard
          title="Online"
          value={counts.online}
          description="Operating normally"
          icon={CheckCircle2}
          iconColor="bg-emerald-50 text-emerald-600"
        />
        <SummaryCard
          title="Degraded"
          value={counts.degraded}
          description="Require attention"
          icon={Activity}
          iconColor="bg-amber-50 text-amber-600"
        />
        <SummaryCard
          title="Offline"
          value={counts.offline}
          description="Currently unavailable"
          icon={AlertTriangle}
          iconColor="bg-red-50 text-red-600"
        />
      </section>

      {/* Server inventory */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-semibold text-slate-900">
              Server inventory
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredServers.length} of {servers.length} servers displayed
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative sm:w-64">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search servers..."
                className={`${inputClass} pl-9`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={`${inputClass} sm:w-40`}
              aria-label="Filter by status"
            >
              <option value="ALL">All statuses</option>
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            Loading servers...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50/80">
                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3.5">Server</th>
                  <th className="px-4 py-3.5">Provider</th>
                  <th className="px-4 py-3.5">Environment</th>
                  <th className="px-4 py-3.5">Resources</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredServers.map((server) => (
                  <tr
                    key={server.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-slate-100 p-2.5 text-slate-600">
                          <Monitor size={18} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            {server.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {server.ipAddress || server.hostname || "No address"}
                          </p>
                          {server.operatingSystem && (
                            <p className="mt-0.5 text-xs text-slate-400">
                              {server.operatingSystem}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Cloud size={16} className="text-slate-400" />
                        <div>
                          <p className="font-medium text-slate-700">
                            {server.provider}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                            <MapPin size={11} />
                            {server.region}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Layers size={16} className="text-slate-400" />
                        <div>
                          <p className="font-medium text-slate-700">
                            {server.environment.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {server.environment.project.name}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          <Cpu size={13} className="text-slate-400" />
                          {server.cpuCores} vCPU
                        </span>
                        <span className="flex items-center gap-1">
                          <MemoryStick size={13} className="text-slate-400" />
                          {server.ramGb} GB
                        </span>
                        <span className="flex items-center gap-1">
                          <HardDrive size={13} className="text-slate-400" />
                          {server.storageGb} GB
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={server.status} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => openEditForm(server)}
                          title="Edit server"
                          aria-label={`Edit ${server.name}`}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(server)}
                          title="Delete server"
                          aria-label={`Delete ${server.name}`}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredServers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                        <Server size={23} />
                      </div>
                      <p className="font-medium text-slate-700">
                        {search || statusFilter !== "ALL"
                          ? "No matching servers"
                          : "No servers registered"}
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        {search || statusFilter !== "ALL"
                          ? "Try changing your search or filter."
                          : "Add your first server to get started."}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-400 sm:flex-row">
          <span>CloudOps Manager · Server management</span>
          <span>Connected to backend API</span>
        </div>
      </section>

      {/* Add / Edit modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                  <Server size={20} />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900">
                    {editingId ? "Edit server" : "Add new server"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Configure your infrastructure details.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Environment
                </label>
                <select
                  required
                  value={environmentId}
                  onChange={(event) => setEnvironmentId(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select an environment</option>
                  {environments.map((environment) => (
                    <option key={environment.id} value={environment.id}>
                      {environment.project.name} / {environment.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-800">
                  General information
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      Server name
                    </label>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className={inputClass}
                      placeholder="web-server-01"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      Provider
                    </label>
                    <input
                      required
                      value={provider}
                      onChange={(event) => setProvider(event.target.value)}
                      className={inputClass}
                      placeholder="AWS"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      Region
                    </label>
                    <input
                      required
                      value={region}
                      onChange={(event) => setRegion(event.target.value)}
                      className={inputClass}
                      placeholder="eu-west-1"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      IP address
                    </label>
                    <input
                      value={ipAddress}
                      onChange={(event) => setIpAddress(event.target.value)}
                      className={inputClass}
                      placeholder="10.0.1.10"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      Hostname
                    </label>
                    <input
                      value={hostname}
                      onChange={(event) => setHostname(event.target.value)}
                      className={inputClass}
                      placeholder="server.example.com"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      Operating system
                    </label>
                    <input
                      value={operatingSystem}
                      onChange={(event) =>
                        setOperatingSystem(event.target.value)
                      }
                      className={inputClass}
                      placeholder="Red Hat Enterprise Linux 9"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-800">
                  Server capacity
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      CPU cores
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="256"
                      value={cpuCores}
                      onChange={(event) => setCpuCores(event.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      RAM (GB)
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="4096"
                      value={ramGb}
                      onChange={(event) => setRamGb(event.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-600">
                      Storage (GB)
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="100000"
                      value={storageGb}
                      onChange={(event) => setStorageGb(event.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Server status
                </label>
                <select
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as ServerStatus)
                  }
                  className={inputClass}
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={saving}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Create server"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
