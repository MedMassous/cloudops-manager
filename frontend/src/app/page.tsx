
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  CircleAlert,
  Cloud,
  FolderKanban,
  Layers,
  Server,
  ShieldCheck,
  XCircle,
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
  { label: string; className: string; dot: string }
> = {
  ONLINE: {
    label: "Online",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
  },
  DEGRADED: {
    label: "Degraded",
    className: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dot: "bg-amber-500",
  },
  OFFLINE: {
    label: "Offline",
    className: "bg-red-50 text-red-700 ring-red-600/20",
    dot: "bg-red-500",
  },
  UNKNOWN: {
    label: "Unknown",
    className: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
  },
};

function ServerStatusBadge({ status }: { status: ServerStatus }) {
  const config = statusConfig[status] || statusConfig.UNKNOWN;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${config.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

function SectionHeader({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="text-base font-bold tracking-tight text-slate-900">
          {title}
        </h3>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>

      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 transition hover:text-blue-800"
        >
          {linkLabel || "View all"}
          <ArrowUpRight size={15} />
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  const router = useRouter();

  const [authChecking, setAuthChecking] = useState(true);

  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [servers, setServers] = useState<ServerRecord[]>([]);

  const [projectCount, setProjectCount] = useState(0);
  const [environmentCount, setEnvironmentCount] = useState(0);
  const [serverCount, setServerCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      router.replace("/login");
      return;
    }

    setAuthChecking(false);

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
  }, [router]);

  if (authChecking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-slate-500">
          Checking authentication...
        </p>
      </div>
    );
  }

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

  const healthPercentage =
    serverCount > 0 ? Math.round((onlineCount / serverCount) * 100) : 0;

  const providerDistribution = Object.entries(
    servers.reduce<Record<string, number>>((result, server) => {
      const provider = server.provider || "Unknown";
      result[provider] = (result[provider] || 0) + 1;
      return result;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const stats = [
    {
      label: "Total projects",
      value: projectCount,
      detail: "Registered cloud projects",
      icon: FolderKanban,
      color: "bg-blue-50 text-blue-600",
      accent: "bg-blue-500",
      href: "/projects",
    },
    {
      label: "Environments",
      value: environmentCount,
      detail: "Across all projects",
      icon: Layers,
      color: "bg-violet-50 text-violet-600",
      accent: "bg-violet-500",
      href: "/environments",
    },
    {
      label: "Total servers",
      value: serverCount,
      detail: "Registered infrastructure",
      icon: Server,
      color: "bg-emerald-50 text-emerald-600",
      accent: "bg-emerald-500",
      href: "/servers",
    },
    {
      label: "Needs attention",
      value: activeAlerts,
      detail: "Degraded or offline servers",
      icon: CircleAlert,
      color: "bg-amber-50 text-amber-600",
      accent: "bg-amber-500",
      href: "/alerts",
    },
  ];

  const quickLinks = [
    {
      title: "Projects",
      description: "Organize your cloud projects",
      href: "/projects",
      icon: FolderKanban,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Servers",
      description: "Manage infrastructure resources",
      href: "/servers",
      icon: Server,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Applications",
      description: "Manage deployed applications",
      href: "/applications",
      icon: Boxes,
      color: "bg-violet-50 text-violet-600",
    },
    {
      title: "Monitoring",
      description: "Review infrastructure metrics",
      href: "/monitoring",
      icon: Activity,
      color: "bg-orange-50 text-orange-600",
    },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-7">
      {/* Welcome section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#142b50] via-[#193b70] to-[#2456a0] p-6 text-white shadow-lg shadow-blue-950/10 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-40 h-64 w-64 rounded-full border-[30px] border-white/5" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
              <Cloud size={14} />
              Cloud infrastructure workspace
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Infrastructure overview
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-6 text-blue-100/80">
              Monitor your cloud resources, manage deployments and keep track
              of your infrastructure from one central workspace.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/servers"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-blue-900 shadow-sm transition hover:bg-blue-50"
              >
                <Server size={16} />
                Manage servers
                <ArrowRight size={15} />
              </Link>

              <Link
                href="/monitoring"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Activity size={16} />
                View monitoring
              </Link>
            </div>
          </div>

          <div className="relative min-w-[190px] rounded-xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-sm text-blue-100">
              <ShieldCheck size={17} />
              Infrastructure health
            </div>

            <div className="mt-4 flex items-end gap-2">
              <span className="text-4xl font-bold tracking-tight">
                {loading || serverCount === 0 ? "—" : `${healthPercentage}%`}
              </span>
              <span className="mb-1 text-xs text-blue-100/70">
                online
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{ width: `${loading ? 0 : healthPercentage}%` }}
              />
            </div>

            <p className="mt-3 text-xs text-blue-100/70">
              {loading
                ? "Loading infrastructure..."
                : `${onlineCount} of ${serverCount} servers online`}
            </p>
          </div>
        </div>
      </section>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <CircleAlert size={19} />
          {error}
        </div>
      )}

      {/* KPI cards */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              At a glance
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Summary of your infrastructure resources
            </p>
          </div>
          <span className="hidden text-xs text-slate-400 sm:block">
            Live API data
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <Link
                key={stat.label}
                href={stat.href}
                className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {stat.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                      {loading ? "—" : stat.value}
                    </p>
                  </div>

                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <Icon size={21} />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <p className="text-xs text-slate-400">{stat.detail}</p>
                  <ArrowUpRight
                    size={16}
                    className="text-slate-300 transition group-hover:text-blue-600"
                  />
                </div>

                <div className={`absolute bottom-0 left-0 h-1 w-full ${stat.accent} opacity-0 transition group-hover:opacity-100`} />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Server health and provider distribution */}
      <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader
            title="Server health"
            description="Current status of registered infrastructure"
            href="/servers"
            linkLabel="All servers"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: "Online",
                value: onlineCount,
                icon: CheckCircle2,
                color: "text-emerald-600",
                background: "bg-emerald-50",
              },
              {
                label: "Degraded",
                value: degradedCount,
                icon: Activity,
                color: "text-amber-600",
                background: "bg-amber-50",
              },
              {
                label: "Offline",
                value: offlineCount,
                icon: XCircle,
                color: "text-red-600",
                background: "bg-red-50",
              },
              {
                label: "Unknown",
                value: unknownCount,
                icon: CircleAlert,
                color: "text-slate-500",
                background: "bg-slate-100",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                >
                  <div className={`mb-4 flex h-9 w-9 items-center justify-center rounded-lg ${item.background} ${item.color}`}>
                    <Icon size={18} />
                  </div>
                  <p className="text-2xl font-bold text-slate-900">
                    {loading ? "—" : item.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {item.label}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-5 rounded-xl bg-blue-50/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Overall server availability
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Based on current server status
                </p>
              </div>
              <span className="text-lg font-bold text-blue-700">
                {loading || serverCount === 0 ? "—" : `${healthPercentage}%`}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${loading ? 0 : healthPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <SectionHeader
            title="Cloud providers"
            description="Distribution of registered servers"
          />

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Loading provider data...
            </div>
          ) : providerDistribution.length === 0 ? (
            <div className="rounded-xl bg-slate-50 py-10 text-center">
              <Cloud className="mx-auto mb-2 text-slate-300" size={28} />
              <p className="text-sm text-slate-500">
                No server data available.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {providerDistribution.map(([provider, count], index) => {
                const percentage =
                  serverCount > 0 ? (count / serverCount) * 100 : 0;

                const barColors = [
                  "bg-blue-600",
                  "bg-violet-500",
                  "bg-emerald-500",
                  "bg-amber-500",
                  "bg-slate-400",
                ];

                return (
                  <div key={provider}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${barColors[index % barColors.length]}`} />
                        <span className="font-semibold text-slate-700">
                          {provider}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-slate-500">
                        {count} servers · {Math.round(percentage)}%
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${barColors[index % barColors.length]}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <Link
            href="/servers"
            className="mt-6 flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            Explore infrastructure
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* Server inventory */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeader
          title="Server inventory"
          description="Overview of your registered infrastructure resources"
          href="/servers"
          linkLabel="Manage servers"
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/70 text-xs uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 font-semibold">Server</th>
                <th className="px-4 py-3 font-semibold">Provider</th>
                <th className="px-4 py-3 font-semibold">Region</th>
                <th className="px-4 py-3 font-semibold">Resources</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                    Loading server inventory...
                  </td>
                </tr>
              ) : servers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <Server className="mx-auto mb-2 text-slate-300" size={28} />
                    <p className="font-medium text-slate-600">
                      No servers registered yet
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Add a server to start managing your infrastructure.
                    </p>
                    <Link
                      href="/servers"
                      className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-800"
                    >
                      Go to servers <ArrowRight size={14} />
                    </Link>
                  </td>
                </tr>
              ) : (
                servers.map((server) => (
                  <tr
                    key={server.id}
                    className="border-b border-slate-100 last:border-0 transition hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <Server size={17} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            {server.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {server.ipAddress || server.hostname || "No address"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 font-medium text-slate-600">
                      {server.provider}
                    </td>

                    <td className="px-4 py-4 text-slate-500">
                      {server.region}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                        <span className="rounded-md bg-slate-100 px-2 py-1">
                          {server.cpuCores} vCPU
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-1">
                          {server.ramGb} GB RAM
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-1">
                          {server.storageGb} GB
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <ServerStatusBadge status={server.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && servers.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-400">
            Showing {servers.length} of {serverCount} registered servers.
          </div>
        )}
      </section>

      {/* Environments */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <SectionHeader
          title="Environments"
          description="Deployment environments grouped by project"
          href="/environments"
          linkLabel="All environments"
        />

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-400">
            Loading environments...
          </div>
        ) : environments.length === 0 ? (
          <div className="rounded-xl bg-slate-50 py-10 text-center">
            <Layers className="mx-auto mb-2 text-slate-300" size={28} />
            <p className="text-sm font-medium text-slate-600">
              No environments registered yet
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {environments.map((environment) => (
              <div
                key={environment.id}
                className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                    <Layers size={19} />
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
                    {environment.type}
                  </span>
                </div>

                <h4 className="mt-4 font-semibold text-slate-800">
                  {environment.name}
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  {environment.project.name}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3">
                  <span className="text-xs text-slate-400">
                    Connected servers
                  </span>
                  <span className="text-sm font-bold text-slate-700">
                    {environment._count.servers}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick access */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Quick access
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Navigate to your most-used infrastructure tools
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                href={item.href}
                className="group flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
              >
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon size={21} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-800">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.description}
                  </p>
                </div>

                <ArrowUpRight
                  size={17}
                  className="shrink-0 text-slate-300 transition group-hover:text-blue-600"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400">
        <p>CloudOps Manager · Infrastructure workspace</p>
        <p>Projects, environments and servers connected to API</p>
      </footer>
    </div>
  );
}
