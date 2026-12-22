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

export default function ServersPage() {
  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [role, setRole] = useState<UserRole | null>(null);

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

  const canManage = canManageResources(role);
  const canDelete = canDeleteResources(role);

  const loadData = useCallback(async () => {
    try {
      const [serverResult, environmentResult] = await Promise.all([
        apiRequest<ApiResponse<ServerRecord>>("/api/servers?limit=100"),
        apiRequest<ApiResponse<Environment>>("/api/environments?limit=100"),
      ]);

      setError("");
      setServers(serverResult.data);
      setEnvironments(environmentResult.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load servers or environments."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRole(getStoredUser()?.role ?? null);
    void loadData();
  }, [loadData]);

  const counts = useMemo(
    () => ({
      total: servers.length,
      online: servers.filter((s) => s.status === "ONLINE").length,
      degraded: servers.filter((s) => s.status === "DEGRADED").length,
      offline: servers.filter((s) => s.status === "OFFLINE").length,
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
          server.hostname || "",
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
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save server. Check the information and permissions."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(server: ServerRecord) {
    if (!window.confirm(`Are you sure you want to delete ${server.name}?`)) {
      return;
    }

    try {
      setError("");
      await apiRequest(`/api/servers/${server.id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not delete server. Check your Admin permissions."
      );
    }
  }

  return (
    <PageContainer>
      <PageHeader
        icon={Server}
        title="Servers"
        description="Manage and monitor your cloud compute inventory."
        badge={role && !canManage ? <ReadOnlyBadge /> : undefined}
        actions={
          canManage ? (
            <button type="button" onClick={openAddForm} className={BTN_PRIMARY}>
              <Plus size={17} />
              Add server
            </button>
          ) : undefined
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total servers"
          value={loading ? "—" : counts.total}
          detail="Registered infrastructure"
          icon={Server}
          iconClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Online"
          value={loading ? "—" : counts.online}
          detail="Operating normally"
          icon={CheckCircle2}
          iconClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Degraded"
          value={loading ? "—" : counts.degraded}
          detail="Require attention"
          icon={Activity}
          iconClass="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="Offline"
          value={loading ? "—" : counts.offline}
          detail="Currently unavailable"
          icon={AlertTriangle}
          iconClass="bg-rose-50 text-rose-600"
        />
      </section>

      <section className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Server inventory
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
              {filteredServers.length} of {servers.length} servers displayed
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
                placeholder="Search servers..."
                className={`${INPUT_CLASS} bg-slate-50 pl-10 focus:bg-white`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={`${SELECT_CLASS} sm:w-44`}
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
          <LoadingState message="Loading servers..." />
        ) : filteredServers.length === 0 ? (
          <EmptyState
            icon={Server}
            title={
              search || statusFilter !== "ALL"
                ? "No matching servers"
                : "No servers registered"
            }
            description={
              search || statusFilter !== "ALL"
                ? "Try changing your search or filter."
                : "Add your first server to get started."
            }
            action={
              !search && statusFilter === "ALL" && canManage ? (
                <button
                  type="button"
                  onClick={openAddForm}
                  className={BTN_PRIMARY}
                >
                  <Plus size={16} />
                  Add server
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Server</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Environment</th>
                  <th className="px-4 py-3">Resources</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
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
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                          <Monitor size={17} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {server.name}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-500">
                            {server.ipAddress || server.hostname || "No address"}
                          </p>
                          {server.operatingSystem && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {server.operatingSystem}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Cloud size={15} className="text-slate-400" />
                        <div>
                          <p className="font-medium text-slate-800">
                            {server.provider}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 font-mono text-xs text-slate-400">
                            <MapPin size={11} />
                            {server.region}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Layers size={15} className="text-slate-400" />
                        <div>
                          <p className="font-medium text-slate-800">
                            {server.environment.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {server.environment.project.name}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Cpu size={13} className="text-slate-400" />
                          {server.cpuCores} vCPU
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MemoryStick size={13} className="text-slate-400" />
                          {server.ramGb} GB
                        </span>
                        <span className="inline-flex items-center gap-1">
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
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => openEditForm(server)}
                            title="Edit server"
                            aria-label={`Edit ${server.name}`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={15} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(server)}
                            title="Delete server"
                            aria-label={`Delete ${server.name}`}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                        {!canManage && !canDelete && (
                          <span className="text-xs text-slate-400">
                            Read only
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <Modal
          title={editingId ? "Edit server" : "Add new server"}
          subtitle="Configure your infrastructure details."
          icon={Server}
          onClose={() => setFormOpen(false)}
          disabled={saving}
          maxWidthClass="max-w-2xl"
        >
          <form onSubmit={handleSave}>
            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-6">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Environment <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={environmentId}
                  onChange={(event) => setEnvironmentId(event.target.value)}
                  className={SELECT_CLASS}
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
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  General information
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Server name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className={INPUT_CLASS}
                      placeholder="web-server-01"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Provider <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={provider}
                      onChange={(event) => setProvider(event.target.value)}
                      className={INPUT_CLASS}
                      placeholder="AWS"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Region <span className="text-rose-500">*</span>
                    </label>
                    <input
                      required
                      value={region}
                      onChange={(event) => setRegion(event.target.value)}
                      className={`${INPUT_CLASS} font-mono`}
                      placeholder="eu-west-1"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      IP address
                    </label>
                    <input
                      value={ipAddress}
                      onChange={(event) => setIpAddress(event.target.value)}
                      className={`${INPUT_CLASS} font-mono`}
                      placeholder="10.0.1.10"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Hostname
                    </label>
                    <input
                      value={hostname}
                      onChange={(event) => setHostname(event.target.value)}
                      className={`${INPUT_CLASS} font-mono`}
                      placeholder="server.example.com"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Operating system
                    </label>
                    <input
                      value={operatingSystem}
                      onChange={(event) =>
                        setOperatingSystem(event.target.value)
                      }
                      className={INPUT_CLASS}
                      placeholder="Ubuntu 24.04 LTS"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Server capacity
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      CPU cores
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="256"
                      value={cpuCores}
                      onChange={(event) => setCpuCores(event.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      RAM (GB)
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="4096"
                      value={ramGb}
                      onChange={(event) => setRamGb(event.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Storage (GB)
                    </label>
                    <input
                      required
                      type="number"
                      min="1"
                      max="100000"
                      value={storageGb}
                      onChange={(event) => setStorageGb(event.target.value)}
                      className={`${INPUT_CLASS} font-mono tabular-nums`}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Server status
                </label>
                <select
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as ServerStatus)
                  }
                  className={SELECT_CLASS}
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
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
                    : "Add server"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PageContainer>
  );
}
