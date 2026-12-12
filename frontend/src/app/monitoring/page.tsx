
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

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  percentage,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  percentage?: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>

      {percentage !== undefined && (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-500 transition-all"
            style={{
              width: `${Math.min(100, Math.max(0, percentage))}%`,
            }}
          />
        </div>
      )}
    </div>
  );
}

function UsageBar({ value }: { value: number }) {
  const color =
    value >= 85
      ? "bg-red-500"
      : value >= 65
        ? "bg-amber-500"
        : "bg-emerald-500";

  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
      <span className="text-xs font-medium text-slate-600">{value}%</span>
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
    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      setCanSimulate(user?.role === "ADMIN" || user?.role === "DEVOPS");

      const savedSettings = JSON.parse(
        localStorage.getItem("cloudopsSettings") || "null"
      );

      if (typeof savedSettings?.monitoring === "boolean") {
        setMonitoringPreference(savedSettings.monitoring);
      }
    } catch {
      setCanSimulate(false);
    }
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
    } catch {
      setError("Failed to load servers. Please try again.");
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
    } catch {
      setError("Failed to load monitoring metrics.");
      setMetrics([]);
    } finally {
      setMetricsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServers();
  }, [loadServers]);

  useEffect(() => {
    if (selectedServerId) {
      loadMetrics(selectedServerId);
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
    } catch {
      setError("Failed to generate simulated metrics.");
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

  const statusColor =
    selectedServer?.status === "ONLINE"
      ? "bg-emerald-50 text-emerald-700"
      : selectedServer?.status === "DEGRADED"
        ? "bg-amber-50 text-amber-700"
        : selectedServer?.status === "OFFLINE"
          ? "bg-red-50 text-red-700"
          : "bg-slate-100 text-slate-600";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
            <span>Infrastructure</span>
            <span>/</span>
            <span className="text-slate-600">Monitoring</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Activity size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Monitoring
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Track infrastructure performance and server availability.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={selectedServerId}
            onChange={(event) => {
              setMetrics([]);
              setSelectedServerId(event.target.value);
            }}
            disabled={serversLoading || servers.length === 0}
            className="min-w-48 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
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
            onClick={refreshData}
            disabled={serversLoading || metricsLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={serversLoading || metricsLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {canSimulate && (
            <button
              type="button"
              onClick={generateMetrics}
              disabled={!selectedServerId || generating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Activity
                size={16}
                className={generating ? "animate-pulse" : ""}
              />
              {generating ? "Generating..." : "Generate sample data"}
            </button>
          )}
        </div>
      </header>

      {/* Errors */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle size={17} />
          {error}
        </div>
      )}

      {/* Local monitoring preference notice */}
      {!monitoringPreference && (
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <Activity size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Monitoring preference is disabled</p>
            <p className="mt-0.5 text-blue-700">
              This browser preference does not stop backend metric collection.
              Existing monitoring data remains available.
            </p>
          </div>
        </div>
      )}

      {/* Simulated data notice */}
      {simulatedData && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Simulated monitoring data</p>
            <p className="mt-0.5 text-amber-700">
              These metrics are generated for demonstration purposes and do
              not represent actual server performance.
            </p>
          </div>
        </div>
      )}

      {/* Infrastructure overview */}
      <section className="grid gap-4 sm:grid-cols-2">
        <MetricCard
          title="Total servers"
          value={String(servers.length)}
          subtitle="Registered infrastructure"
          icon={ServerIcon}
          color="bg-blue-50 text-blue-600"
        />

        <MetricCard
          title="Online servers"
          value={String(onlineServers)}
          subtitle="Reported online status"
          icon={CheckCircle2}
          color="bg-emerald-50 text-emerald-600"
        />
      </section>

      {/* Loading */}
      {serversLoading && (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading infrastructure...
        </div>
      )}

      {/* No servers */}
      {!serversLoading && servers.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <ServerIcon className="mx-auto mb-4 text-slate-300" size={32} />
          <h2 className="font-semibold text-slate-800">
            No servers available
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Add a server before monitoring its metrics.
          </p>
        </div>
      )}

      {/* Selected server */}
      {!serversLoading && selectedServer && (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
                  <ServerIcon size={22} />
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Selected server
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900">
                    {selectedServer.name}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {selectedServer.provider} · {selectedServer.region}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${statusColor}`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {selectedServer.status}
                </span>

                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock size={14} />
                  {latestMetric
                    ? new Date(latestMetric.recordedAt).toLocaleString()
                    : "No recorded metrics"}
                </span>
              </div>
            </div>
          </section>

          {/* Server performance */}
          <section className="grid gap-4 sm:grid-cols-3">
            <MetricCard
              title="CPU usage"
              value={latestMetric ? `${latestMetric.cpuUsage}%` : "—"}
              subtitle="Processor utilization"
              icon={Cpu}
              color="bg-blue-50 text-blue-600"
              percentage={latestMetric?.cpuUsage}
            />

            <MetricCard
              title="Memory usage"
              value={latestMetric ? `${latestMetric.memoryUsage}%` : "—"}
              subtitle="Memory utilization"
              icon={Database}
              color="bg-violet-50 text-violet-600"
              percentage={latestMetric?.memoryUsage}
            />

            <MetricCard
              title="Availability"
              value={latestMetric ? `${latestMetric.availability}%` : "—"}
              subtitle="Latest recorded availability"
              icon={Wifi}
              color="bg-emerald-50 text-emerald-600"
              percentage={latestMetric?.availability}
            />
          </section>

          {/* Performance chart */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Performance history
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  CPU and memory utilization over time.
                </p>
              </div>

              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                <Activity size={14} />
                {metrics.length} recorded data points
              </span>
            </div>

            {metricsLoading ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Loading metrics...
              </div>
            ) : metrics.length === 0 ? (
              <div className="py-16 text-center">
                <Gauge className="mx-auto mb-3 text-slate-300" size={30} />
                <p className="font-medium text-slate-700">
                  No monitoring data yet
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  {canSimulate
                    ? "Generate sample data to populate the performance chart."
                    : "No metrics have been recorded for this server."}
                </p>
              </div>
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 10, right: 12, left: -15, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e2e8f0"
                    />
                    <XAxis
                      dataKey="time"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={25}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                        fontSize: "12px",
                      }}
                      formatter={(value) => [`${value}%`]}
                    />
                    <Legend
                      verticalAlign="top"
                      align="right"
                      iconType="circle"
                      wrapperStyle={{
                        fontSize: "12px",
                        paddingBottom: "20px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="cpuUsage"
                      name="CPU"
                      stroke="#3b82f6"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="memoryUsage"
                      name="Memory"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Recent metrics */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h2 className="font-semibold text-slate-900">Recent metrics</h2>
              <p className="mt-1 text-sm text-slate-500">
                Latest recorded performance measurements.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-3.5">Recorded at</th>
                    <th className="px-4 py-3.5">CPU</th>
                    <th className="px-4 py-3.5">Memory</th>
                    <th className="px-4 py-3.5">Availability</th>
                    <th className="px-5 py-3.5">Source</th>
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
                        <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                          {new Date(metric.recordedAt).toLocaleString()}
                        </td>

                        <td className="px-4 py-3.5">
                          <UsageBar value={metric.cpuUsage} />
                        </td>

                        <td className="px-4 py-3.5">
                          <UsageBar value={metric.memoryUsage} />
                        </td>

                        <td className="px-4 py-3.5 font-medium text-slate-700">
                          {metric.availability}%
                        </td>

                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              metric.source === "SIMULATED"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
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
                        className="px-5 py-10 text-center text-sm text-slate-400"
                      >
                        No metrics recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-400">
              CloudOps Manager · Monitoring data from backend API
            </div>
          </section>
        </>
      )}
    </div>
  );
}
