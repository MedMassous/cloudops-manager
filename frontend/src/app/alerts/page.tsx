
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Plus,
  RefreshCw,
  CheckCircle,
  Trash2,
  AlertTriangle,
  X,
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

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder:text-gray-400";

const selectClass =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100";

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<Alert["severity"]>("WARNING");
  const [serverId, setServerId] = useState("");

  async function loadData() {
    try {
      setError("");
      const [alertsResponse, serversResponse] = await Promise.all([
        apiRequest<ApiResponse<Alert[]>>("/api/alerts?limit=100"),
        apiRequest<ApiResponse<Server[]>>("/api/servers?limit=100"),
      ]);

      setAlerts(alertsResponse.data);
      setServers(serversResponse.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load alerts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filteredAlerts = useMemo(
    () =>
      alerts.filter(
        (alert) =>
          (severityFilter === "ALL" || alert.severity === severityFilter) &&
          (statusFilter === "ALL" || alert.status === statusFilter)
      ),
    [alerts, severityFilter, statusFilter]
  );

  const activeCount = alerts.filter((a) => a.status === "ACTIVE").length;
  const criticalCount = alerts.filter(
    (a) => a.severity === "CRITICAL" && a.status === "ACTIVE"
  ).length;

  async function createAlert(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!serverId) {
      setError("Please select a server.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await apiRequest<Alert>("/api/alerts", {
        method: "POST",
        body: JSON.stringify({ title, message, severity, serverId }),
      });

      setTitle("");
      setMessage("");
      setSeverity("WARNING");
      setServerId("");
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create alert.");
    } finally {
      setSaving(false);
    }
  }

  async function resolveAlert(id: string) {
    try {
      setError("");
      await apiRequest<Alert>(`/api/alerts/${id}/resolve`, {
        method: "PATCH",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve alert.");
    }
  }

  async function deleteAlert(id: string) {
    if (!window.confirm("Are you sure you want to delete this alert?")) return;

    try {
      setError("");
      await apiRequest<void>(`/api/alerts/${id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete alert.");
    }
  }

  function severityStyle(value: Alert["severity"]) {
    switch (value) {
      case "CRITICAL":
        return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
      case "WARNING":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
      default:
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
    }
  }

  function statusStyle(value: Alert["status"]) {
    return value === "ACTIVE"
      ? "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300"
      : "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300";
  }

  return (
    <div className="space-y-6 text-gray-900 dark:text-gray-100">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Bell className="h-6 w-6" />
            <h1 className="text-2xl font-semibold">Alerts</h1>
          </div>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Review and manage infrastructure incidents and warnings.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadData}
            className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? "Cancel" : "Create alert"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Total alerts", value: alerts.length },
          { label: "Active alerts", value: activeCount },
          { label: "Active critical alerts", value: criticalCount },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900"
          >
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
              {item.label}
            </p>
            <p className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={createAlert}
          className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900"
        >
          <h2 className="font-semibold">Create new alert</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Alert title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={2}
                maxLength={150}
                placeholder="High CPU usage"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Server</label>
              <select
                value={serverId}
                onChange={(e) => setServerId(e.target.value)}
                required
                className={inputClass}
              >
                <option value="">Select a server</option>
                {servers.map((server) => (
                  <option key={server.id} value={server.id}>{server.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Severity</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as Alert["severity"])}
                className={inputClass}
              >
                <option value="CRITICAL">Critical</option>
                <option value="WARNING">Warning</option>
                <option value="INFO">Info</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Message</label>
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={500}
                placeholder="Describe the incident..."
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || servers.length === 0}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create alert"}
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-3">
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className={selectClass}
        >
          <option value="ALL">All severities</option>
          <option value="CRITICAL">Critical</option>
          <option value="WARNING">Warning</option>
          <option value="INFO">Info</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={selectClass}
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="RESOLVED">Resolved</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <h2 className="font-semibold">Alert history</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {filteredAlerts.length} alert(s) found
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-600 dark:text-gray-400">
            Loading alerts...
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="p-10 text-center">
            <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-gray-500 dark:text-gray-400" />
            <p className="font-medium">No alerts found</p>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              There are no alerts matching your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                <tr>
                  {["Incident", "Server", "Severity", "Status", "Created", "Actions"].map((heading) => (
                    <th key={heading} className="whitespace-nowrap px-5 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredAlerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/60">
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900 dark:text-gray-100">{alert.title}</p>
                      {alert.message && (
                        <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">{alert.message}</p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-gray-800 dark:text-gray-200">
                      {alert.server?.name ?? "Unknown"}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${severityStyle(alert.severity)}`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(alert.status)}`}>
                        {alert.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-gray-600 dark:text-gray-400">
                      {new Date(alert.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        {alert.status === "ACTIVE" && (
                          <button
                            onClick={() => resolveAlert(alert.id)}
                            title="Resolve alert"
                            className="rounded-lg p-2 text-green-700 hover:bg-green-100 dark:text-green-400 dark:hover:bg-green-950"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteAlert(alert.id)}
                          title="Delete alert"
                          className="rounded-lg p-2 text-red-700 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-950"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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
