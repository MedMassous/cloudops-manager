
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  Boxes,
  Cloud,
  FolderKanban,
  LayoutDashboard,
  Server,
  Settings,
  ShieldCheck,
  Users,
  Layers,
  LogOut,
  UserRound,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

type User = {
  id: string;
  email: string;
  fullName: string;
  role: string;
};

type Alert = {
  id: string;
  status: "ACTIVE" | "RESOLVED";
};

type AlertsResponse = {
  data: Alert[];
  meta?: unknown;
};

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, href: "/" },
  { label: "Projects", icon: FolderKanban, href: "/projects" },
  { label: "Environments", icon: Layers, href: "/environments" },
  { label: "Servers", icon: Server, href: "/servers" },
  { label: "Applications", icon: Boxes, href: "/applications" },
  { label: "Monitoring", icon: Activity, href: "/monitoring" },
  { label: "Alerts", icon: Bell, href: "/alerts" },
  { label: "Users", icon: Users, href: "/users", adminOnly: true },
  { label: "Settings", icon: Settings, href: "/settings" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [hasActiveAlerts, setHasActiveAlerts] = useState(false);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("user");
      }
    }
  }, []);

  // Check for active alerts immediately and every 5 seconds.
  useEffect(() => {
    let isMounted = true;

    async function loadAlertStatus() {
      try {
        const response = await apiRequest<AlertsResponse>(
          "/api/alerts?limit=100"
        );

        if (isMounted) {
          setHasActiveAlerts(
            response.data.some((alert) => alert.status === "ACTIVE")
          );
        }
      } catch (error) {
        console.error("Failed to load alert status:", error);
      }
    }

    loadAlertStatus();

    const intervalId = window.setInterval(loadAlertStatus, 5000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  function handleLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    router.replace("/login");
    router.refresh();
  }

  const visibleNavigation = navigation.filter(
    (item) => !item.adminOnly || user?.role === "ADMIN"
  );

  return (
    <aside className="z-20 flex w-full shrink-0 flex-col border-b border-slate-800 bg-[#101827] text-white md:sticky md:top-0 md:h-screen md:w-[260px] md:border-b-0 md:border-r">
      <div className="flex items-center gap-3 px-5 py-5 md:px-6 md:py-7">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-900/30">
          <Cloud size={22} strokeWidth={2.2} />
        </div>

        <div>
          <h1 className="text-[15px] font-bold tracking-tight">
            CloudOps Manager
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Infrastructure platform
          </p>
        </div>
      </div>

      <div className="px-4 pb-3">
        <p className="mb-3 hidden px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 md:block">
          Workspace
        </p>

        <nav className="flex gap-1 overflow-x-auto pb-3 md:flex-col md:overflow-visible md:pb-0">
          {visibleNavigation.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-blue-600 text-white shadow-md shadow-blue-950/30"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon size={18} strokeWidth={1.9} />
                <span>{item.label}</span>

                {item.label === "Alerts" && hasActiveAlerts && (
                  <span
                    className="ml-auto hidden h-1.5 w-1.5 rounded-full bg-orange-400 md:block"
                    aria-label="Active alerts"
                    title="Active alerts"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto hidden space-y-4 p-4 md:block">
        <div className="rounded-xl border border-slate-700/70 bg-slate-800/50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck size={18} className="text-emerald-400" />
            <span className="text-xs font-semibold text-slate-200">
              Infrastructure
            </span>
          </div>

          <p className="text-xs leading-5 text-slate-400">
            Manage your cloud resources, monitor performance and track alerts
            from one workspace.
          </p>
        </div>

        {user && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800/60 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-blue-400">
              <UserRound size={20} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user.fullName}
              </p>

              <p className="truncate text-xs text-slate-400">
                {user.email}
              </p>

              <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-blue-400">
                {user.role}
              </p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition-all hover:bg-red-500/10 hover:text-red-400"
        >
          <LogOut size={18} strokeWidth={1.9} />
          <span>Logout</span>
        </button>

        <p className="px-2 text-[10px] text-slate-600">
          CLOUDOPS MANAGER · 2026
        </p>
      </div>
    </aside>
  );
}
