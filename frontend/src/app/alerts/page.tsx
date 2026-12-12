
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Plus,
  RefreshCw,
  CheckCircle,
  Trash2,
  AlertTriangle,
  X,
  Search,
  ShieldAlert,
  Clock3,
  Server as ServerIcon,
  Pencil,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

interface Server {
  id: string;
  name: string;
}

interface Alert {
  id: string;
  title: string;
  message?: string | null;
  severity: "CRITICAL" | "WARNING" | "INFO";
  status: "ACTIVE" | "RESOLVED";
  createdAt: string;
  resolvedAt?: string | null;
  server: Server;
}

interface ApiResponse<T> {
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
  };
}

type Severity = Alert["severity"];
type Role = "ADMIN" | "DEVOPS" | "VIEWER";

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

function SeverityBadge({ severity }: { severity: Severity }) {
  const styles = {
    CRITICAL: "bg-red-50 text-red-700 ring-red-600/20",
    WARNING: "bg-amber-50 text-amber-700 ring-amber-600/20",
    INFO: "bg-blue-50 text-blue-700 ring-blue-600/20",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[severity]}`}
    >
      {severity}
    </span>
  );
}

function StatusBadge({ status }: { status: Alert["status"] }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        status === "ACTIVE"
          ? "bg-orange-50 text-orange-700"
          : "bg-green-50 text-green-700"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "ACTIVE" ? "bg-orange-500" : "bg-green-500"
        }`}
      />
      {status}
    </span>
  );
}

function SummaryCard({
  label,
  value,
  description,
  icon: Icon,
  iconStyle,
}: {
  label: string;
  value: number;
  description: string;
  icon: React.ElementType;
  iconStyle: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>
        <div className={`rounded-xl p-3 ${iconStyle}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [servers, setServers] = useState<Server[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingAlert, setEditingAlert] = useState<Alert | null>(null);

  const [role, setRole] = useState<Role | null>(null);

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<Severity>("WARNING");
  const [serverId, setServerId] = useState("");

  const canManage = role === "ADMIN" || role === "DEVOPS";
  const canDelete = role === "ADMIN";

  const loadData = useCallback(async () => {
    try {
      const [alertsResponse, serversResponse] = await Promise.all([
        apiRequest<ApiResponse<Alert[]>>("/api/alerts?limit=100"),
        apiRequest<ApiResponse<Server[]>>("/api/servers?limit=100"),
      ]);

      setAlerts(alertsResponse.data ?? []);
      setServers(serversResponse.data ?? []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load alerts."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("user");
      if (savedUser) {
        const user = JSON.parse(savedUser);
        setRole(user.role ?? null);
      }
    } catch {
      setRole(null);
    }

    void loadData();
  }, [loadData]);

  const filteredAlerts = useMemo(() => {
    const query = search.toLowerCase().trim();

    return alerts.filter((alert) => {
      const matchesSearch =
        !query ||
        alert.title.toLowerCase().includes(query) ||
        (alert.message ?? "").toLowerCase().includes(query) ||
        (alert.server?.name ?? "").toLowerCase().includes(query);

      const matchesSeverity =
        severityFilter === "ALL" || alert.severity === severityFilter;

      const matchesStatus =
        statusFilter === "ALL" || alert.status === statusFilter;

      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [alerts, search, severityFilter, statusFilter]);

  const activeCount = alerts.filter(
    (alert) => alert.status === "ACTIVE"
  ).length;

  const criticalCount = alerts.filter(
    (alert) =>
      alert.severity === "CRITICAL" && alert.status === "ACTIVE"
  ).length;

  const resolvedCount = alerts.filter(
    (alert) => alert.status === "RESOLVED"
  ).length;

  function openCreateForm() {
    setEditingAlert(null);
    setTitle("");
    setMessage("");
    setSeverity("WARNING");
    setServerId("");
    setError("");
    setShowForm(true);
  }

  function openEditForm(alert: Alert) {
    setEditingAlert(alert);
    setTitle(alert.title);
    setMessage(alert.message ?? "");
    setSeverity(alert.severity);
    setServerId(alert.server?.id ?? "");
    setError("");
    setShowForm(true);
  }

  function closeForm() {
    if (saving) return;
    setShowForm(false);
    setEditingAlert(null);
    setError("");
  }

  async function saveAlert(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!serverId) {
      setError("Please select a server.");
      return;
    }

    const payload = {
      title: title.trim(),
      message: message.trim(),
      severity,
      serverId,
    };

    if (payload.title.length < 2 || payload.title.length > 150) {
      setError("Title must contain between 2 and 150 characters.");
      return;
    }

    if (payload.message.length > 500) {
      setError("Message cannot exceed 500 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      if (editingAlert) {
        await apiRequest<Alert>(`/api/alerts/${editingAlert.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest<Alert>("/api/alerts", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setShowForm(false);
      setEditingAlert(null);
      setTitle("");
      setMessage("");
      setSeverity("WARNING");
      setServerId("");

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save alert."
      );
    } finally {
      setSaving(false);
    }
  }

  async function resolveAlert(id: string) {
    try {
      setActionId(id);
      setError("");

      await apiRequest<Alert>(`/api/alerts/${id}/resolve`, {
        method: "PATCH",
      });

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to resolve alert."
      );
    } finally {
      setActionId("");
    }
  }

  async function deleteAlert(id: string) {
    if (!window.confirm("Are you sure you want to delete this alert?")) {
      return;
    }

    try {
      setActionId(id);
      setError("");

      await apiRequest<void>(`/api/alerts/${id}`, {
        method: "DELETE",
      });

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete alert."
      );
    } finally {
      setActionId("");
    }
  }

  async function refreshData() {
    setRefreshing(true);
    await loadData();
  }

  return (
    <div className="space-y-7 pb-8 text-gray-900">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Alerts
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              Monitor and manage infrastructure incidents.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={refreshData}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          {canManage && (
            <button
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Create alert
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="flex-1">{error}</p>
          <button
            onClick={() => setError("")}
            className="rounded p-1 hover:bg-red-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total alerts"
          value={alerts.length}
          description="All recorded alerts"
          icon={Bell}
          iconStyle="bg-blue-50 text-blue-600"
        />
        <SummaryCard
          label="Active alerts"
          value={activeCount}
          description="Awaiting resolution"
          icon={AlertTriangle}
          iconStyle="bg-orange-50 text-orange-600"
        />
        <SummaryCard
          label="Critical alerts"
          value={criticalCount}
          description="Active critical incidents"
          icon={ShieldAlert}
          iconStyle="bg-red-50 text-red-600"
        />
        <SummaryCard
          label="Resolved alerts"
          value={resolvedCount}
          description="Successfully resolved"
          icon={CheckCircle}
          iconStyle="bg-green-50 text-green-600"
        />
      </div>

      {/* Create / Edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={saveAlert}
            className="my-auto w-full max-w-xl space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingAlert ? "Edit alert" : "Create new alert"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {editingAlert
                    ? "Update the incident details."
                    : "Report an infrastructure incident."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Alert title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  minLength={2}
                  maxLength={150}
                  placeholder="High CPU usage"
                  className={inputClass}
                />
                <p className="mt-1 text-right text-xs text-gray-400">
                  {title.length}/150
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Server
                </label>
                <select
                  value={serverId}
                  onChange={(e) => setServerId(e.target.value)}
                  required
                  className={inputClass}
                >
                  <option value="">Select a server</option>
                  {servers.map((server) => (
                    <option key={server.id} value={server.id}>
                      {server.name}
                    </option>
                  ))}
                </select>

                {servers.length === 0 && (
                  <p className="mt-1.5 text-xs text-amber-600">
                    No servers available. Add a server first.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Severity
                </label>
                <select
                  value={severity}
                  onChange={(e) =>
                    setSeverity(e.target.value as Severity)
                  }
                  className={inputClass}
                >
                  <option value="CRITICAL">Critical</option>
                  <option value="WARNING">Warning</option>
                  <option value="INFO">Info</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Message{" "}
                  <span className="font-normal text-gray-400">
                    (optional)
                  </span>
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Describe the incident..."
                  className={inputClass}
                />
                <p className="mt-1 text-right text-xs text-gray-400">
                  {message.length}/500
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || servers.length === 0}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingAlert
                    ? "Save changes"
                    : "Create alert"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search alerts, messages or servers..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className={`${inputClass} w-auto min-w-36`}
            >
              <option value="ALL">All severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="WARNING">Warning</option>
              <option value="INFO">Info</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`${inputClass} w-auto min-w-36`}
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alert history */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Alert history</h2>
            <p className="mt-0.5 text-sm text-gray-500">
              Review incidents and their current status.
            </p>
          </div>
          <span className="text-sm font-medium text-gray-500">
            {filteredAlerts.length} result
            {filteredAlerts.length !== 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-14 text-sm text-gray-500">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Loading alerts...
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
              <Bell className="h-7 w-7" />
            </div>
            <h3 className="font-semibold text-gray-900">
              No alerts found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {search || severityFilter !== "ALL" || statusFilter !== "ALL"
                ? "Try changing your filters."
                : "No incidents have been recorded yet."}
            </p>
            {canManage && (
              <button
                onClick={openCreateForm}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Create alert
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Incident</th>
                  <th className="px-5 py-3.5 font-semibold">Server</th>
                  <th className="px-5 py-3.5 font-semibold">Severity</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Created</th>
                  <th className="px-5 py-3.5 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredAlerts.map((alert) => (
                  <tr
                    key={alert.id}
                    className="transition hover:bg-gray-50/80"
                  >
                    <td className="min-w-64 px-5 py-4">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 rounded-lg p-2 ${
                            alert.severity === "CRITICAL"
                              ? "bg-red-50 text-red-600"
                              : alert.severity === "WARNING"
                                ? "bg-amber-50 text-amber-600"
                                : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">
                            {alert.title}
                          </p>
                          {alert.message && (
                            <p className="mt-1 max-w-sm text-xs leading-5 text-gray-500">
                              {alert.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                      <span className="inline-flex items-center gap-2">
                        <ServerIcon className="h-4 w-4 text-gray-400" />
                        {alert.server?.name ?? "Unknown"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <SeverityBadge severity={alert.severity} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <StatusBadge status={alert.status} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-500">
                      <span className="inline-flex items-center gap-2">
                        <Clock3 className="h-3.5 w-3.5 text-gray-400" />
                        {new Date(alert.createdAt).toLocaleString()}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        {canManage && (
                          <>
                            <button
                              onClick={() => openEditForm(alert)}
                              title="Edit alert"
                              disabled={!!actionId}
                              className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            {alert.status === "ACTIVE" && (
                              <button
                                onClick={() => resolveAlert(alert.id)}
                                title="Resolve alert"
                                disabled={!!actionId}
                                className="rounded-lg p-2 text-green-600 transition hover:bg-green-50 disabled:opacity-50"
                              >
                                {actionId === alert.id ? (
                                  <RefreshCw className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle className="h-4 w-4" />
                                )}
                              </button>
                            )}
                          </>
                        )}

                        {canDelete && (
                          <button
                            onClick={() => deleteAlert(alert.id)}
                            title="Delete alert"
                            disabled={!!actionId}
                            className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}

                        {!canManage && !canDelete && (
                          <span className="text-xs text-gray-400">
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
      </div>
    </div>
  );
}
