"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Gauge,
  RefreshCw,
  Server as ServerIcon,
  Wifi,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest } from "@/lib/api";
import {
  canManageResources,
  getStoredSettings,
  getStoredUser,
} from "@/lib/auth";
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  EmptyState,
  ErrorBanner,
  LoadingState,
  PageContainer,
  PageHeader,
  ReadOnlyBadge,
  SELECT_CLASS,
  StatCard,
  StatusBadge,
} from "@/components/ui";

interface Server {
  id: string;
  name: string;
  provider: string;
  region: string;
  status: string;
}

interface Metric {
  id: string;
  cpuUsage: number;
  memoryUsage: number;
  availability: number;
  source: "REAL" | "SIMULATED";
  recordedAt: string;
}

function UsageBar({ value, tone = "blue" }: { value: number; tone?: "blue" | "indigo" }) {
  const color =
    value >= 85
      ? "bg-rose-500"
      : value >= 65
        ? "bg-amber-500"
        : tone === "indigo"
          ? "bg-indigo-500"
          : "bg-blue-600";

  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
      <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
        {value}%
      </span>
    </div>
  );
}

export default function MonitoringPage() {
  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServerId, setSelectedServerId] = useState("");
  const [metrics, setMetrics] = useState<Metric[]>([]);

  const [serversLoading, setServersLoading] = useState(true);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [error, setError] = useState("");
  const [canSimulate, setCanSimulate] = useState(false);
  const [monitoringPreference, setMonitoringPreference] = useState(true);

  useEffect(() => {
    const user = getStoredUser();
    setCanSimulate(canManageResources(user?.role));
    setMonitoringPreference(getStoredSettings().monitoring);
  }, []);

  const loadServers = useCallback(async () => {
    setServersLoading(true);
    setError("");

    try {
      const response = await apiRequest<{ data: Server[] }>(
        "/api/servers?limit=100"
      );

      const serverList = response.data || [];
      setServers(serverList);

      setSelectedServerId((current) => {
        if (current && serverList.some((server) => server.id === current)) {
          return current;
        }
        return serverList[0]?.id || "";
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load servers."
      );
    } finally {
      setServersLoading(false);
    }
  }, []);

  const loadMetrics = useCallback(async (serverId: string) => {
    if (!serverId) {
      setMetrics([]);
      return;
    }

    setMetricsLoading(true);
    setError("");

    try {
      const response = await apiRequest<{ data: Metric[] }>(
        `/api/metrics?serverId=${serverId}&limit=100`
      );
      setMetrics((response.data || []).slice().reverse());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load monitoring metrics."
      );
      setMetrics([]);
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServers();
  }, [loadServers]);

  useEffect(() => {
    if (selectedServerId) {
      void loadMetrics(selectedServerId);
    } else {
      setMetrics([]);
    }
  }, [selectedServerId, loadMetrics]);

  async function generateMetrics() {
    if (!selectedServerId || !canSimulate) return;

    setGenerating(true);
    setError("");

    try {
      const data = await apiRequest<Metric[]>(
        `/api/metrics/simulate/${selectedServerId}`,
        { method: "POST" }
      );
      setMetrics(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to generate simulated metrics."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function refreshData() {
    if (selectedServerId) {
      await loadMetrics(selectedServerId);
    } else {
      await loadServers();
    }
  }

  const selectedServer = servers.find(
    (server) => server.id === selectedServerId
  );
  const latestMetric = metrics[metrics.length - 1];
  const onlineServers = servers.filter(
    (server) => server.status === "ONLINE"
  ).length;
  const simulatedData = metrics.some(
    (metric) => metric.source === "SIMULATED"
  );

  const chartData = useMemo(
    () =>
      metrics.map((metric) => ({
        ...metric,
        time: new Date(metric.recordedAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      })),
    [metrics]
  );

  return (
    <PageContainer>
      <PageHeader
        icon={Activity}
        title="Monitoring"
        description="Track CPU, memory utilization, and server availability."
        badge={!canSimulate ? <ReadOnlyBadge /> : undefined}
        actions={
          <>
            <select
              value={selectedServerId}
              onChange={(event) => {
                setMetrics([]);
                setSelectedServerId(event.target.value);
              }}
              disabled={serversLoading || servers.length === 0}
              aria-label="Select server"
              className={`${SELECT_CLASS} w-auto min-w-48`}
            >
              <option value="">Select a server</option>
              {servers.map((server) => (
                <option key={server.id} value={server.id}>
                  {server.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={serversLoading || metricsLoading}
              className={BTN_SECONDARY}
            >
              <RefreshCw
                size={15}
                className={
                  serversLoading || metricsLoading ? "animate-spin" : ""
                }
              />
              Refresh
            </button>

            {canSimulate && (
              <button
                type="button"
                onClick={() => void generateMetrics()}
                disabled={!selectedServerId || generating}
                className={BTN_PRIMARY}
              >
                <Activity
                  size={15}
                  className={generating ? "animate-pulse" : ""}
                />
                {generating ? "Generating..." : "Generate sample data"}
              </button>
            )}
          </>
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      {!monitoringPreference && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <Activity size={17} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Monitoring preference is disabled</p>
            <p className="mt-0.5 text-blue-700">
              This browser preference does not stop backend metric collection.
              Existing monitoring data remains available.
            </p>
          </div>
        </div>
      )}

      {simulatedData && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Simulated monitoring data</p>
            <p className="mt-0.5 text-amber-700">
              These metrics are generated for demonstration purposes and do not
              represent live server telemetry.
            </p>
          </div>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Total servers"
          value={serversLoading ? "—" : servers.length}
          detail="Registered infrastructure"
          icon={ServerIcon}
          iconClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Online servers"
          value={serversLoading ? "—" : onlineServers}
          detail="Reported online status"
          icon={CheckCircle2}
          iconClass="bg-emerald-50 text-emerald-600"
        />
      </section>

      {serversLoading && (
        <div className={CARD_CLASS}>
          <LoadingState message="Loading infrastructure..." />
        </div>
      )}

      {!serversLoading && servers.length === 0 && (
        <div className={CARD_CLASS}>
          <EmptyState
            icon={ServerIcon}
            title="No servers available"
            description="Add a server before monitoring its metrics."
          />
        </div>
      )}

      {!serversLoading && selectedServer && (
        <>
          <section className={`p-5 ${CARD_CLASS}`}>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <ServerIcon size={21} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Selected server
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                    {selectedServer.name}
                  </h2>
                  <p className="font-mono text-xs text-slate-500">
                    {selectedServer.provider} · {selectedServer.region}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={selectedServer.status} />
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400 tabular-nums">
                  <Clock size={13} />
                  {latestMetric
                    ? new Date(latestMetric.recordedAt).toLocaleString()
                    : "No recorded metrics"}
                </span>
              </div>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="CPU usage"
              value={latestMetric ? `${latestMetric.cpuUsage}%` : "—"}
              detail="Processor utilization"
              icon={Cpu}
              iconClass="bg-blue-50 text-blue-600"
              accentClass="bg-blue-600"
              percentage={latestMetric?.cpuUsage}
            />
            <StatCard
              label="Memory usage"
              value={latestMetric ? `${latestMetric.memoryUsage}%` : "—"}
              detail="Memory utilization"
              icon={Database}
              iconClass="bg-indigo-50 text-indigo-600"
              accentClass="bg-indigo-600"
              percentage={latestMetric?.memoryUsage}
            />
            <StatCard
              label="Availability"
              value={latestMetric ? `${latestMetric.availability}%` : "—"}
              detail="Latest recorded availability"
              icon={Wifi}
              iconClass="bg-emerald-50 text-emerald-600"
              accentClass="bg-emerald-500"
              percentage={latestMetric?.availability}
            />
          </section>

          <section className={`p-5 sm:p-6 ${CARD_CLASS}`}>
            <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Performance history
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  CPU and memory utilization over time.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-400 tabular-nums">
                <Activity size={13} />
                {metrics.length} data points
              </span>
            </div>

            {metricsLoading ? (
              <LoadingState message="Loading metrics..." />
            ) : metrics.length === 0 ? (
              <EmptyState
                icon={Gauge}
                title="No monitoring data yet"
                description={
                  canSimulate
                    ? "Generate sample data to populate the performance chart."
                    : "No metrics have been recorded for this server."
                }
              />
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e2e8f0"
                    />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={25}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                        boxShadow: "0 10px 25px rgba(15,23,42,0.08)",
                        fontSize: "12px",
                        color: "#0f172a",
                      }}
                      formatter={(value) => [`${value}%`]}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      iconType="circle"
                      wrapperStyle={{
                        fontSize: "12px",
                        paddingBottom: "18px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="cpuUsage"
                      name="CPU"
                      stroke="#2563eb"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5, fill: "#2563eb" }}
                    />
                    <Line
                      type="monotone"
                      dataKey="memoryUsage"
                      name="Memory"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5, fill: "#6366f1" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <section className={`overflow-hidden ${CARD_CLASS}`}>
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <h2 className="text-base font-bold text-slate-900">
                Recent metrics
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Latest recorded performance measurements.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80">
                  <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Recorded at</th>
                    <th className="px-4 py-3">CPU</th>
                    <th className="px-4 py-3">Memory</th>
                    <th className="px-4 py-3">Availability</th>
                    <th className="px-6 py-3">Source</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {[...metrics]
                    .reverse()
                    .slice(0, 10)
                    .map((metric) => (
                      <tr
                        key={metric.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                          {new Date(metric.recordedAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3.5">
                          <UsageBar value={metric.cpuUsage} tone="blue" />
                        </td>
                        <td className="px-4 py-3.5">
                          <UsageBar value={metric.memoryUsage} tone="indigo" />
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
                          {metric.availability}%
                        </td>
                        <td className="px-6 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                              metric.source === "SIMULATED"
                                ? "bg-amber-50 text-amber-700 ring-amber-600/20"
                                : "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                            }`}
                          >
                            {metric.source}
                          </span>
                        </td>
                      </tr>
                    ))}

                  {metrics.length === 0 && !metricsLoading && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-10 text-center text-sm text-slate-400"
                      >
                        No metrics recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </PageContainer>
  );
}
