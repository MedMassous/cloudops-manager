"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bell,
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
import {
  CARD_CLASS,
  EmptyState,
  EnvironmentTypeBadge,
  ErrorBanner,
  LoadingState,
  PageContainer,
  StatCard,
  StatusBadge,
} from "@/components/ui";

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

type Application = {
  id: string;
  status: string;
};

type AlertRecord = {
  id: string;
  severity: "CRITICAL" | "WARNING" | "INFO";
  status: "ACTIVE" | "RESOLVED";
};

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
        <p className="mt-0.5 text-sm text-slate-500">{description}</p>
      </div>

      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
        >
          {linkLabel || "View all"}
          <ArrowUpRight size={15} />
        </Link>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);

  const [projectCount, setProjectCount] = useState(0);
  const [environmentCount, setEnvironmentCount] = useState(0);
  const [serverCount, setServerCount] = useState(0);
  const [applicationCount, setApplicationCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [
          projectResult,
          environmentResult,
          serverResult,
          applicationResult,
          alertResult,
        ] = await Promise.all([
          apiRequest<ApiResponse<Project>>("/api/projects?limit=100"),
          apiRequest<ApiResponse<Environment>>("/api/environments?limit=100"),
          apiRequest<ApiResponse<ServerRecord>>("/api/servers?limit=100"),
          apiRequest<ApiResponse<Application>>("/api/applications?limit=100"),
          apiRequest<ApiResponse<AlertRecord>>("/api/alerts?limit=100"),
        ]);

        setEnvironments(environmentResult.data);
        setServers(serverResult.data);
        setAlerts(alertResult.data);

        setProjectCount(projectResult.meta.total);
        setEnvironmentCount(environmentResult.meta.total);
        setServerCount(serverResult.meta.total);
        setApplicationCount(applicationResult.meta.total);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load dashboard data. Please check your connection."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  const onlineCount = servers.filter((s) => s.status === "ONLINE").length;
  const degradedCount = servers.filter((s) => s.status === "DEGRADED").length;
  const offlineCount = servers.filter((s) => s.status === "OFFLINE").length;
  const unknownCount = servers.filter((s) => s.status === "UNKNOWN").length;

  const activeAlertCount = alerts.filter((a) => a.status === "ACTIVE").length;
  const criticalAlertCount = alerts.filter(
    (a) => a.status === "ACTIVE" && a.severity === "CRITICAL"
  ).length;

  const healthPercentage =
    serverCount > 0 ? Math.round((onlineCount / serverCount) * 100) : 0;

  const providerDistribution = Object.entries(
    servers.reduce<Record<string, number>>((result, server) => {
      const provider = server.provider || "Unknown";
      result[provider] = (result[provider] || 0) + 1;
      return result;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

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
      description: "Track deployed services & versions",
      href: "/applications",
      icon: Boxes,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Monitoring",
      description: "Review CPU, memory & uptime",
      href: "/monitoring",
      icon: Activity,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <PageContainer>
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b1220] via-[#13254a] to-[#1d4ed8] p-6 text-white shadow-lg shadow-slate-900/15 sm:p-8">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-blue-100 backdrop-blur-sm">
              <Cloud size={13} />
              Cloud infrastructure workspace
              {!loading && (
                <span className="ml-1 rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] tabular-nums text-white">
                  {applicationCount} apps
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Infrastructure overview
            </h1>

            <p className="mt-2 max-w-lg text-sm leading-6 text-blue-100/80">
              Monitor your cloud resources, track application deployments, and
              respond to active incidents from one unified console.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/servers"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-blue-50"
              >
                <Server size={16} />
                Manage servers
                <ArrowRight size={15} />
              </Link>

              <Link
                href="/monitoring"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Activity size={16} />
                View monitoring
              </Link>
            </div>
          </div>

          <div className="min-w-[210px] rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-100/90">
              <ShieldCheck size={16} className="text-emerald-300" />
              Server health
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-bold tracking-tight tabular-nums">
                {loading || serverCount === 0 ? "—" : `${healthPercentage}%`}
              </span>
              <span className="text-xs font-medium text-blue-100/75">
                online
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{ width: `${loading ? 0 : healthPercentage}%` }}
              />
            </div>

            <p className="mt-3 font-mono text-[11px] text-blue-100/80 tabular-nums">
              {loading
                ? "Loading infrastructure..."
                : `${onlineCount} / ${serverCount} servers online`}
            </p>
          </div>
        </div>
      </section>

      {error && <ErrorBanner message={error} onDismiss={() => setError("")} />}

      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total projects"
          value={loading ? "—" : projectCount}
          detail="Registered cloud projects"
          icon={FolderKanban}
          iconClass="bg-blue-50 text-blue-600"
          accentClass="bg-blue-600"
          href="/projects"
        />
        <StatCard
          label="Environments"
          value={loading ? "—" : environmentCount}
          detail={`${applicationCount} deployed applications`}
          icon={Layers}
          iconClass="bg-indigo-50 text-indigo-600"
          accentClass="bg-indigo-600"
          href="/environments"
        />
        <StatCard
          label="Total servers"
          value={loading ? "—" : serverCount}
          detail={`${onlineCount} online · ${degradedCount + offlineCount} attention`}
          icon={Server}
          iconClass="bg-emerald-50 text-emerald-600"
          accentClass="bg-emerald-600"
          href="/servers"
        />
        <StatCard
          label="Active alerts"
          value={loading ? "—" : activeAlertCount}
          detail={
            criticalAlertCount > 0
              ? `${criticalAlertCount} critical incident${criticalAlertCount === 1 ? "" : "s"}`
              : "No active critical incidents"
          }
          icon={Bell}
          iconClass={
            criticalAlertCount > 0
              ? "bg-rose-50 text-rose-600"
              : "bg-amber-50 text-amber-600"
          }
          accentClass={criticalAlertCount > 0 ? "bg-rose-600" : "bg-amber-500"}
          href="/alerts"
        />
      </section>

      {/* Server health + Cloud providers */}
      <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className={`p-5 sm:p-6 ${CARD_CLASS}`}>
          <SectionHeader
            title="Server health"
            description="Current status distribution of registered servers"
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
                color: "text-rose-600",
                background: "bg-rose-50",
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
                  <div
                    className={`mb-3.5 flex h-9 w-9 items-center justify-center rounded-lg ${item.background} ${item.color}`}
                  >
                    <Icon size={18} />
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    {loading ? "—" : item.value}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    {item.label}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Overall server availability
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Calculated from reported server status
                </p>
              </div>
              <span className="font-mono text-lg font-bold text-blue-700 tabular-nums">
                {loading || serverCount === 0 ? "—" : `${healthPercentage}%`}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all"
                style={{ width: `${loading ? 0 : healthPercentage}%` }}
              />
            </div>
          </div>
        </div>

        <div className={`p-5 sm:p-6 ${CARD_CLASS}`}>
          <SectionHeader
            title="Cloud providers"
            description="Distribution of registered servers"
          />

          {loading ? (
            <LoadingState message="Loading providers..." />
          ) : providerDistribution.length === 0 ? (
            <EmptyState
              icon={Cloud}
              title="No server data yet"
              description="Register servers to view cloud provider distribution."
            />
          ) : (
            <div className="space-y-4">
              {providerDistribution.map(([provider, count], index) => {
                const percentage =
                  serverCount > 0 ? (count / serverCount) * 100 : 0;
                const barColors = [
                  "bg-blue-600",
                  "bg-indigo-500",
                  "bg-emerald-500",
                  "bg-amber-500",
                  "bg-slate-400",
                ];

                return (
                  <div key={provider}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${barColors[index % barColors.length]}`}
                        />
                        <span className="font-semibold text-slate-700">
                          {provider}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                        {count} · {Math.round(percentage)}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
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
            className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            Explore infrastructure
            <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {/* Server inventory */}
      <section className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="p-5 sm:px-6 sm:pt-6">
          <SectionHeader
            title="Server inventory"
            description="Overview of your registered compute resources"
            href="/servers"
            linkLabel="Manage servers"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-6 py-3">Server</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Resources</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12">
                    <LoadingState message="Loading server inventory..." />
                  </td>
                </tr>
              ) : servers.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      icon={Server}
                      title="No servers registered yet"
                      description="Add a server to start monitoring and organizing deployments."
                      action={
                        <Link
                          href="/servers"
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
                        >
                          Go to servers <ArrowRight size={14} />
                        </Link>
                      }
                    />
                  </td>
                </tr>
              ) : (
                servers.slice(0, 8).map((server) => (
                  <tr
                    key={server.id}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <Server size={16} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {server.name}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-slate-400">
                            {server.ipAddress || server.hostname || "No address"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 font-medium text-slate-700">
                      {server.provider}
                    </td>

                    <td className="px-4 py-4 font-mono text-xs text-slate-500">
                      {server.region}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1.5 font-mono text-[11px] font-medium text-slate-600 tabular-nums">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5">
                          {server.cpuCores} vCPU
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5">
                          {server.ramGb} GB
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5">
                          {server.storageGb} GB
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <StatusBadge status={server.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && servers.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-3 text-xs text-slate-400 tabular-nums">
            Showing {Math.min(8, servers.length)} of {serverCount} registered
            servers.
          </div>
        )}
      </section>

      {/* Environments */}
      <section className={`p-5 sm:p-6 ${CARD_CLASS}`}>
        <SectionHeader
          title="Environments"
          description="Deployment environments grouped by project"
          href="/environments"
          linkLabel="All environments"
        />

        {loading ? (
          <LoadingState message="Loading environments..." />
        ) : environments.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No environments registered yet"
            description="Create environments to group your servers and applications."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {environments.map((environment) => (
              <div
                key={environment.id}
                className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Layers size={18} />
                  </div>
                  <EnvironmentTypeBadge type={environment.type} />
                </div>

                <h4 className="mt-3.5 font-semibold text-slate-900">
                  {environment.name}
                </h4>
                <p className="mt-0.5 text-xs text-slate-500">
                  {environment.project.name}
                </p>

                <div className="mt-3.5 flex items-center justify-between border-t border-slate-200/60 pt-3">
                  <span className="text-xs text-slate-400">
                    Connected servers
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-800 tabular-nums">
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
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            Quick access
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Jump directly to your infrastructure workflows
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className={`group flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md ${CARD_CLASS}`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.color}`}
                >
                  <Icon size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {item.description}
                  </p>
                </div>
                <ArrowUpRight
                  size={16}
                  className="shrink-0 text-slate-300 transition group-hover:text-blue-600"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </PageContainer>
  );
}
