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
  Layers,
  LogOut,
  Server,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import {
  clearSession,
  getStoredUser,
  getUserInitials,
  type SessionUser,
} from "@/lib/auth";

type AlertSummary = {
  id: string;
  status: "ACTIVE" | "RESOLVED";
};

type AlertsResponse = {
  data: AlertSummary[];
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

  const [user, setUser] = useState<SessionUser | null>(null);
  const [activeAlertCount, setActiveAlertCount] = useState(0);

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadAlertCount() {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      try {
        const response = await apiRequest<AlertsResponse>(
          "/api/alerts?limit=100"
        );
        if (isMounted) {
          setActiveAlertCount(
            response.data.filter((alert) => alert.status === "ACTIVE").length
          );
        }
      } catch {
        // Ignore transient polling failures in navigation rail
      }
    }

    void loadAlertCount();
    const intervalId = window.setInterval(() => void loadAlertCount(), 10000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  function handleLogout() {
    clearSession();
    router.replace("/login");
    router.refresh();
  }

  const visibleNavigation = navigation.filter(
    (item) => !item.adminOnly || user?.role === "ADMIN"
  );

  return (
    <aside className="z-20 flex w-full shrink-0 flex-col border-b border-slate-800/80 bg-[#0b1220] text-white md:sticky md:top-0 md:h-screen md:w-[260px] md:border-b-0 md:border-r">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 md:px-6 md:py-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-950/50">
            <Cloud size={21} strokeWidth={2.2} />
          </div>
          <div>
            <h1 className="text-[15px] font-bold tracking-tight text-white">
              CloudOps Manager
            </h1>
            <p className="text-[11px] font-medium text-slate-400">
              Infrastructure platform
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Logout"
          title="Logout"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-400 md:hidden"
        >
          <LogOut size={15} />
          <span className="sr-only sm:not-sr-only">Logout</span>
        </button>
      </div>

      {/* Navigation */}
      <div className="px-3 pb-3 md:px-4">
        <p className="mb-2.5 hidden px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 md:block">
          Workspace
        </p>

        <nav className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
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
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-950/40"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                }`}
              >
                <Icon size={18} strokeWidth={1.9} />
                <span>{item.label}</span>

                {item.label === "Alerts" && activeAlertCount > 0 && (
                  <span
                    className={`ml-auto inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-amber-500/20 text-amber-300 ring-1 ring-inset ring-amber-400/30"
                    }`}
                    title={`${activeAlertCount} active alert${activeAlertCount === 1 ? "" : "s"}`}
                  >
                    {activeAlertCount > 99 ? "99+" : activeAlertCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer user panel */}
      <div className="mt-auto hidden space-y-3 p-4 md:block">
        <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5">
          <div className="mb-1.5 flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-400" />
            <span className="text-xs font-semibold text-slate-200">
              RBAC Protected
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Permissions are enforced server-side across every API resource.
          </p>
        </div>

        {user && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
              {getUserInitials(user.fullName)}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user.fullName}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {user.email}
              </p>
              <span className="mt-1 inline-flex rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-indigo-300 ring-1 ring-inset ring-indigo-400/25">
                {user.role}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-400"
        >
          <LogOut size={17} strokeWidth={1.9} />
          <span>Logout</span>
        </button>

        <p className="px-2 font-mono text-[10px] uppercase tracking-wider text-slate-600">
          CloudOps Manager · 2026
        </p>
      </div>
    </aside>
  );
}
