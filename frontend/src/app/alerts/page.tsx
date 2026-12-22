"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle,
  Clock3,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Server as ServerIcon,
  ShieldAlert,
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
  SeverityBadge,
  StatCard,
  StatusBadge,
} from "@/components/ui";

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

  const [role, setRole] = useState<UserRole | null>(null);

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<Severity>("WARNING");
  const [serverId, setServerId] = useState("");

  const canManage = canManageResources(role);
  const canDelete = canDeleteResources(role);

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
      setError(err instanceof Error ? err.message : "Failed to load alerts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setRole(getStoredUser()?.role ?? null);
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

  const activeCount = alerts.filter((a) => a.status === "ACTIVE").length;
  const criticalCount = alerts.filter(
    (a) => a.severity === "CRITICAL" && a.status === "ACTIVE"
  ).length;
  const resolvedCount = alerts.filter((a) => a.status === "RESOLVED").length;

  function openCreateForm() {
    setEditingAlert(null);
    setTitle("");
    setMessage("");
    setSeverity("WARNING");
    setServerId(servers[0]?.id ?? "");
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
      message: message.trim() || undefined,
      severity,
      serverId,
    };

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
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save alert.");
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
    if (!window.confirm("Are you sure you want to delete this alert?")) return;

    try {
      setActionId(id);
      setError("");
      await apiRequest<void>(`/api/alerts/${id}`, { method: "DELETE" });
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
    <PageContainer>
      <PageHeader
        icon={Bell}
        title="Alerts"
        description="Monitor, triage, and resolve infrastructure incidents."
        badge={role && !canManage ? <ReadOnlyBadge /> : undefined}
        actions={
          <>
            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={refreshing || loading}
              className={BTN_SECONDARY}
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            {canManage && (
              <button
                type="button"
                onClick={openCreateForm}
                className={BTN_PRIMARY}
              >
                <Plus size={16} />
                Create alert
              </button>
            )}
          </>
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total alerts"
          value={loading ? "—" : alerts.length}
          detail="All recorded alerts"
          icon={Bell}
          iconClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Active alerts"
          value={loading ? "—" : activeCount}
          detail="Awaiting resolution"
          icon={AlertTriangle}
          iconClass="bg-amber-50 text-amber-600"
        />
        <StatCard
          label="Critical alerts"
          value={loading ? "—" : criticalCount}
          detail="Active critical incidents"
          icon={ShieldAlert}
          iconClass="bg-rose-50 text-rose-600"
        />
        <StatCard
          label="Resolved alerts"
          value={loading ? "—" : resolvedCount}
          detail="Successfully resolved"
          icon={CheckCircle}
          iconClass="bg-emerald-50 text-emerald-600"
        />
      </section>

      <section className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Alert history
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
              {filteredAlerts.length}{" "}
              {filteredAlerts.length === 1 ? "result" : "results"}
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
                placeholder="Search alerts or servers..."
                className={`${INPUT_CLASS} bg-slate-50 pl-10 focus:bg-white`}
              />
            </div>

            <select
              value={severityFilter}
              onChange={(event) => setSeverityFilter(event.target.value)}
              aria-label="Filter by severity"
              className={`${SELECT_CLASS} sm:w-40`}
            >
              <option value="ALL">All severities</option>
              <option value="CRITICAL">Critical</option>
              <option value="WARNING">Warning</option>
              <option value="INFO">Info</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
              className={`${SELECT_CLASS} sm:w-36`}
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading alerts..." />
        ) : filteredAlerts.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No alerts found"
            description={
              search || severityFilter !== "ALL" || statusFilter !== "ALL"
                ? "Try changing your search or filters."
                : "No incidents have been recorded yet."
            }
            action={
              canManage ? (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className={BTN_PRIMARY}
                >
                  <Plus size={16} />
                  Create alert
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Incident</th>
                  <th className="px-5 py-3">Server</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredAlerts.map((alert) => (
                  <tr
                    key={alert.id}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="min-w-64 px-5 py-4">
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            alert.severity === "CRITICAL"
                              ? "bg-rose-50 text-rose-600"
                              : alert.severity === "WARNING"
                                ? "bg-amber-50 text-amber-600"
                                : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          <AlertTriangle size={15} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {alert.title}
                          </p>
                          {alert.message && (
                            <p className="mt-0.5 max-w-sm text-xs leading-5 text-slate-500">
                              {alert.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <ServerIcon size={14} className="text-slate-400" />
                        {alert.server?.name ?? "Unknown"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <SeverityBadge severity={alert.severity} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <StatusBadge status={alert.status} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-slate-500 tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 size={13} className="text-slate-400" />
                        {new Date(alert.createdAt).toLocaleString()}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center justify-end gap-1">
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditForm(alert)}
                              title="Edit alert"
                              aria-label={`Edit ${alert.title}`}
                              disabled={!!actionId}
                              className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 disabled:opacity-50"
                            >
                              <Pencil size={15} />
                            </button>

                            {alert.status === "ACTIVE" && (
                              <button
                                type="button"
                                onClick={() => void resolveAlert(alert.id)}
                                title="Resolve alert"
                                aria-label={`Resolve ${alert.title}`}
                                disabled={!!actionId}
                                className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-50"
                              >
                                {actionId === alert.id ? (
                                  <RefreshCw
                                    size={15}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <CheckCircle size={15} />
                                )}
                              </button>
                            )}
                          </>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void deleteAlert(alert.id)}
                            title="Delete alert"
                            aria-label={`Delete ${alert.title}`}
                            disabled={!!actionId}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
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

      {showForm && (
        <Modal
          title={editingAlert ? "Edit alert" : "Create new alert"}
          subtitle={
            editingAlert
              ? "Update the incident details."
              : "Report an infrastructure incident."
          }
          icon={Bell}
          onClose={closeForm}
          disabled={saving}
          maxWidthClass="max-w-xl"
        >
          <form onSubmit={saveAlert}>
            <div className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Alert title <span className="text-rose-500">*</span>
                </label>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                  minLength={2}
                  maxLength={150}
                  placeholder="High CPU usage"
                  className={INPUT_CLASS}
                />
                <p className="mt-1 text-right font-mono text-[11px] text-slate-400 tabular-nums">
                  {title.length}/150
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Server <span className="text-rose-500">*</span>
                </label>
                <select
                  value={serverId}
                  onChange={(event) => setServerId(event.target.value)}
                  required
                  className={SELECT_CLASS}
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
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Severity
                </label>
                <select
                  value={severity}
                  onChange={(event) =>
                    setSeverity(event.target.value as Severity)
                  }
                  className={SELECT_CLASS}
                >
                  <option value="CRITICAL">Critical</option>
                  <option value="WARNING">Warning</option>
                  <option value="INFO">Info</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Message{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Describe the incident..."
                  className={`${INPUT_CLASS} resize-none`}
                />
                <p className="mt-1 text-right font-mono text-[11px] text-slate-400 tabular-nums">
                  {message.length}/500
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || servers.length === 0}
                className={BTN_PRIMARY}
              >
                {saving
                  ? "Saving..."
                  : editingAlert
                    ? "Save changes"
                    : "Create alert"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PageContainer>
  );
}
