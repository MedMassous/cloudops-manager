
"use client";

import { useEffect, useState } from "react";
import { Activity, RefreshCw, Server as ServerIcon } from "lucide-react";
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

export default function MonitoringPage() {
  const [servers, setServers] = useState<Server[]>([]);
  const [selectedServerId, setSelectedServerId] = useState("");
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ data: Server[] }>("/api/servers?limit=100")
      .then((response) => {
        setServers(response.data);
        if (response.data.length > 0) {
          setSelectedServerId(response.data[0].id);
        }
      })
      .catch(() => setError("Failed to load servers."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedServerId) {
      setMetrics([]);
      return;
    }

    setLoading(true);
    setError("");

    apiRequest<{ data: Metric[] }>(
      `/api/metrics?serverId=${selectedServerId}&limit=100`
    )
      .then((response) => {
        setMetrics(response.data.reverse());
      })
      .catch(() => {
        setError("Failed to load metrics.");
        setMetrics([]);
      })
      .finally(() => setLoading(false));
  }, [selectedServerId]);

  async function generateMetrics() {
    if (!selectedServerId) return;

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

  const latestMetric = metrics[metrics.length - 1];

  const chartData = metrics.map((metric) => ({
    ...metric,
    time: new Date(metric.recordedAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));

  const selectedServer = servers.find(
    (server) => server.id === selectedServerId
  );

  const isSimulated = metrics.some(
    (metric) => metric.source === "SIMULATED"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-6 w-6" />
            <h1 className="text-2xl font-bold">Monitoring</h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Monitor server performance and availability.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedServerId}
            onChange={(e) => setSelectedServerId(e.target.value)}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
          >
            <option value="">Select a server</option>
            {servers.map((server) => (
              <option key={server.id} value={server.id}>
                {server.name}
              </option>
            ))}
          </select>

          <button
            onClick={generateMetrics}
            disabled={!selectedServerId || generating}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${generating ? "animate-spin" : ""}`} />
            {generating ? "Generating..." : "Generate sample data"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isSimulated && (
        <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-800">
          SIMULATED DATA — These metrics are generated for demonstration purposes.
        </div>
      )}

      {!loading && servers.length === 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <ServerIcon className="mx-auto mb-3 h-8 w-8 text-gray-400" />
          <p className="font-medium">No servers available</p>
          <p className="mt-1 text-sm text-gray-500">
            Add a server before monitoring its metrics.
          </p>
        </div>
      )}

      {selectedServer && (
        <>
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-500">Selected server</p>
            <h2 className="mt-1 text-lg font-semibold text-gray-900">
              {selectedServer.name}
            </h2>
            <p className="text-sm text-gray-500">
              {selectedServer.provider} · {selectedServer.region} ·{" "}
              {selectedServer.status}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MetricCard
              title="CPU Usage"
              value={latestMetric ? `${latestMetric.cpuUsage}%` : "—"}
            />
            <MetricCard
              title="Memory Usage"
              value={latestMetric ? `${latestMetric.memoryUsage}%` : "—"}
            />
            <MetricCard
              title="Availability"
              value={latestMetric ? `${latestMetric.availability}%` : "—"}
            />
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="mb-4">
              <h2 className="font-semibold text-gray-900">
                CPU and Memory History
              </h2>
              <p className="text-sm text-gray-500">
                Recorded performance over time.
              </p>
            </div>

            {loading ? (
              <p className="py-12 text-center text-sm text-gray-500">
                Loading metrics...
              </p>
            ) : metrics.length === 0 ? (
              <p className="py-12 text-center text-sm text-gray-500">
                No metrics available. Generate sample data to see the charts.
              </p>
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} unit="%" />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="cpuUsage"
                      name="CPU"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="memoryUsage"
                      name="Memory"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-3 font-semibold text-gray-900">
              Recent Metrics
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="p-3">Recorded At</th>
                    <th className="p-3">CPU</th>
                    <th className="p-3">Memory</th>
                    <th className="p-3">Availability</th>
                    <th className="p-3">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {[...metrics].reverse().slice(0, 10).map((metric) => (
                    <tr key={metric.id} className="border-b last:border-0">
                      <td className="p-3">
                        {new Date(metric.recordedAt).toLocaleString()}
                      </td>
                      <td className="p-3">{metric.cpuUsage}%</td>
                      <td className="p-3">{metric.memoryUsage}%</td>
                      <td className="p-3">{metric.availability}%</td>
                      <td className="p-3">{metric.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function MetricCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
