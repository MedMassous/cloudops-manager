
"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  Boxes,
  CircleAlert,
  FolderKanban,
  Server,
  Layers,
  Cloud,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

type ApiResponse<T> = {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
};

type ServerStatus = "ONLINE" | "DEGRADED" | "OFFLINE" | "UNKNOWN";

type ServerRecord = {
  id: string;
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
  environment: {
    name: string;
    type: string;
    project: {
      name: string;
    };
  };
};

type Project = {
  id: string;
  name: string;
  description: string | null;
};

type Environment = {
  id: string;
  name: string;
  type: string;
  project: {
    name: string;
  };
  _count: {
    servers: number;
  };
};

const statusConfig: Record<
  ServerStatus,
  { label: string; className: string }
> = {
  ONLINE: {
    label: "Online",
    className: "bg-emerald-100 text-emerald-700",
  },
  DEGRADED: {
    label: "Degraded",
    className: "bg-amber-100 text-amber-700",
  },
  OFFLINE: {
    label: "Offline",
    className: "bg-red-100 text-red-700",
  },
  UNKNOWN: {
    label: "Unknown",
    className: "bg-slate-100 text-slate-600",
  },
};

function ServerStatusBadge({ status }: { status: ServerStatus }) {
  const config = statusConfig[status] || statusConfig.UNKNOWN;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${config.className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {config.label}
    </span>
  );
}

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [servers, setServers] = useState<ServerRecord[]>([]);

  const [projectCount, setProjectCount] = useState(0);
  const [environmentCount, setEnvironmentCount] = useState(0);
  const [serverCount, setServerCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError(null);

        const [projectResult, environmentResult, serverResult] =
          await Promise.all([
            apiRequest<ApiResponse<Project>>("/api/projects?limit=100"),
            apiRequest<ApiResponse<Environment>>(
              "/api/environments?limit=100"
            ),
            apiRequest<ApiResponse<ServerRecord>>(
              "/api/servers?limit=100"
            ),
          ]);

        setProjects(projectResult.data);
        setEnvironments(environmentResult.data);
        setServers(serverResult.data);

        setProjectCount(projectResult.meta.total);
        setEnvironmentCount(environmentResult.meta.total);
        setServerCount(serverResult.meta.total);
      } catch (err) {
        console.error("Could not load dashboard:", err);
        setError(
          "Could not load dashboard data. Please check your connection."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  const onlineCount = servers.filter(
    (server) => server.status === "ONLINE"
  ).length;

  const degradedCount = servers.filter(
    (server) => server.status === "DEGRADED"
  ).length;

  const offlineCount = servers.filter(
    (server) => server.status === "OFFLINE"
  ).length;

  const unknownCount = servers.filter(
    (server) => server.status === "UNKNOWN"
  ).length;

  const activeAlerts = degradedCount + offlineCount;

  const providerDistribution = Object.entries(
    servers.reduce<Record<string, number>>((result, server) => {
      const provider = server.provider || "Unknown";
      result[provider] = (result[provider] || 0) + 1;
      return result;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const stats = [
    {
      label: "Total Projects",
      value: projectCount,
      detail: "Registered cloud projects",
      icon: FolderKanban,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Environments",
      value: environmentCount,
      detail: "Across all projects",
      icon: Layers,
      color: "text-violet-600 bg-violet-50",
    },
    {
      label: "Total Servers",
      value: serverCount,
      detail: "Registered infrastructure",
      icon: Server,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Active Alerts",
      value: activeAlerts,
      detail: "Degraded or offline servers",
      icon: CircleAlert,
      color: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <section className="min-w-0 p-5 md:p-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              Workspace / Overview
            </p>

            <h2 className="mt-1 text-2xl font-bold">
              Dashboard
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Monitor your cloud infrastructure in one place.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/alerts"
              aria-label="View alerts"
              className="rounded-lg border border-slate-200 bg-white p-3 hover:bg-slate-50"
            >
              <Bell size={20} />
            </a>

            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2 pr-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                A
              </div>

              <div>
                <p className="text-sm font-semibold">
                  Administrator
                </p>
                <p className="text-xs text-slate-500">
                  Admin
                </p>
              </div>
            </div>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Statistics */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <article
                key={stat.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <p className="text-sm text-slate-500">
                    {stat.label}
                  </p>

                  <div className={`rounded-lg p-2 ${stat.color}`}>
                    <Icon size={19} />
                  </div>
                </div>

                <p className="my-3 text-3xl font-bold">
                  {loading ? "—" : stat.value}
                </p>

                <p className="text-xs text-slate-500">
                  {stat.detail}
                </p>
              </article>
            );
          })}
        </div>

        {/* Server Status */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h3 className="font-semibold">Server status</h3>
            <p className="mt-1 text-sm text-slate-500">
              Current status of registered infrastructure
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Online",
                value: onlineCount,
                color: "bg-emerald-500",
              },
              {
                label: "Degraded",
                value: degradedCount,
                color: "bg-amber-500",
              },
              {
                label: "Offline",
                value: offlineCount,
                color: "bg-red-500",
              },
              {
                label: "Unknown",
                value: unknownCount,
                color: "bg-slate-400",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-slate-100 p-4"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${item.color}`}
                  />
                  <p className="text-sm text-slate-500">
                    {item.label}
                  </p>
                </div>

                <p className="mt-3 text-2xl font-bold">
                  {loading ? "—" : item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Provider Distribution */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h3 className="font-semibold">Cloud provider distribution</h3>
            <p className="mt-1 text-sm text-slate-500">
              Number of registered servers per provider
            </p>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Loading provider data...
            </p>
          ) : providerDistribution.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No server data available.
            </p>
          ) : (
            <div className="space-y-5">
              {providerDistribution.map(([provider, count]) => {
                const percentage =
                  serverCount > 0 ? (count / serverCount) * 100 : 0;

                return (
                  <div key={provider}>
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="font-medium">{provider}</span>
                      <span className="text-slate-500">
                        {count} servers
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Server Overview */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Server overview</h3>
              <p className="mt-1 text-sm text-slate-500">
                Real server inventory from your database
              </p>
            </div>

            <a
              href="/servers"
              className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              View servers <ArrowUpRight size={16} />
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="px-3 py-3 font-medium">Server</th>
                  <th className="px-3 py-3 font-medium">IP Address</th>
                  <th className="px-3 py-3 font-medium">Provider</th>
                  <th className="px-3 py-3 font-medium">Region</th>
                  <th className="px-3 py-3 font-medium">Resources</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                      Loading servers...
                    </td>
                  </tr>
                ) : servers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                      No servers registered yet.
                    </td>
                  </tr>
                ) : (
                  servers.map((server) => (
                    <tr
                      key={server.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="px-3 py-4">
                        <p className="font-medium">{server.name}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {server.operatingSystem ||
                            server.hostname ||
                            "No extra details"}
                        </p>
                      </td>

                      <td className="px-3 py-4 text-slate-500">
                        {server.ipAddress || "—"}
                      </td>

                      <td className="px-3 py-4">{server.provider}</td>

                      <td className="px-3 py-4 text-slate-500">
                        {server.region}
                      </td>

                      <td className="px-3 py-4 text-slate-600">
                        <p>{server.cpuCores} vCPU</p>
                        <p>{server.ramGb} GB RAM</p>
                        <p>{server.storageGb} GB Storage</p>
                      </td>

                      <td className="px-3 py-4">
                        <ServerStatusBadge status={server.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && (
            <p className="mt-4 text-xs text-slate-400">
              Showing {servers.length} of {serverCount} registered servers.
            </p>
          )}
        </section>

        {/* Environment Overview */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Environment overview</h3>
              <p className="mt-1 text-sm text-slate-500">
                Environments grouped by project
              </p>
            </div>

            <a
              href="/environments"
              className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              View environments <ArrowUpRight size={16} />
            </a>
          </div>

          {loading ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Loading environments...
            </p>
          ) : environments.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No environments registered yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-3 py-3 font-medium">Environment</th>
                    <th className="px-3 py-3 font-medium">Type</th>
                    <th className="px-3 py-3 font-medium">Project</th>
                    <th className="px-3 py-3 font-medium">Servers</th>
                  </tr>
                </thead>
                <tbody>
                  {environments.map((environment) => (
                    <tr
                      key={environment.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="px-3 py-4 font-medium">
                        {environment.name}
                      </td>
                      <td className="px-3 py-4">
                        {environment.type}
                      </td>
                      <td className="px-3 py-4 text-slate-500">
                        {environment.project.name}
                      </td>
                      <td className="px-3 py-4">
                        {environment._count.servers}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Quick Links */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Projects",
              description: "Manage projects and teams",
              href: "/projects",
              icon: FolderKanban,
            },
            {
              title: "Environments",
              description: "Manage deployment environments",
              href: "/environments",
              icon: Layers,
            },
            {
              title: "Servers",
              description: "Review infrastructure resources",
              href: "/servers",
              icon: Server,
            },
            {
              title: "Applications",
              description: "View sample application data",
              href: "/applications",
              icon: Boxes,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <a
                key={item.title}
                href={item.href}
                className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <Icon className="mb-3 text-blue-600" size={22} />
                <p className="font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {item.description}
                </p>
                <ArrowUpRight
                  className="mt-3 text-slate-400 group-hover:text-blue-600"
                  size={17}
                />
              </a>
            );
          })}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>CloudOps Manager · Academic project</p>
          <p>
            Projects, environments and servers connected to API
          </p>
        </footer>
      </section>
    </main>
  );
}
