"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import Sidebar from "./Sidebar";
import { EnvironmentTypeBadge, RoleBadge } from "./ui";
import {
  DEFAULT_WORKSPACE_SETTINGS,
  SETTINGS_STORAGE_KEY,
  SETTINGS_UPDATED_EVENT,
  clearSession,
  getStoredSettings,
  getStoredUser,
  getUserInitials,
  type SessionUser,
  type WorkspaceSettings,
} from "@/lib/auth";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/projects": "Projects",
  "/servers": "Servers",
  "/applications": "Applications",
  "/environments": "Environments",
  "/monitoring": "Monitoring",
  "/alerts": "Alerts",
  "/users": "Users",
  "/settings": "Settings",
};

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const isLoginPage = pathname === "/login";

  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [settings, setSettings] = useState<WorkspaceSettings>(
    DEFAULT_WORKSPACE_SETTINGS
  );

  useEffect(() => {
    if (isLoginPage) {
      setAuthChecking(false);
      return;
    }

    const token = localStorage.getItem("accessToken");
    const storedUser = getStoredUser();

    if (!token) {
      clearSession();
      router.replace("/login");
      return;
    }

    if (pathname === "/users" && storedUser?.role !== "ADMIN") {
      router.replace("/");
      return;
    }

    setUser(storedUser);
    setSettings(getStoredSettings());
    setAuthChecking(false);
  }, [pathname, isLoginPage, router]);

  useEffect(() => {
    function handleSettingsUpdated(event: Event) {
      const custom = event as CustomEvent<WorkspaceSettings>;
      if (custom.detail) {
        setSettings(custom.detail);
      } else {
        setSettings(getStoredSettings());
      }
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === SETTINGS_STORAGE_KEY) {
        setSettings(getStoredSettings());
      }
    }

    window.addEventListener(SETTINGS_UPDATED_EVENT, handleSettingsUpdated);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener(SETTINGS_UPDATED_EVENT, handleSettingsUpdated);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6fa]">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
          Checking authentication...
        </div>
      </div>
    );
  }

  const pageTitle =
    pageTitles[pathname] ||
    Object.entries(pageTitles).find(
      ([path]) => path !== "/" && pathname.startsWith(`${path}/`)
    )?.[1] ||
    "Workspace";

  return (
    <div className="min-h-screen bg-[#f4f6fa] md:flex">
      <Sidebar />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md md:px-7">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <span>Workspace</span>
              <ChevronRight size={12} />
              <span className="truncate font-semibold text-slate-600">
                {pageTitle}
              </span>
            </div>
            <h2 className="truncate text-base font-bold tracking-tight text-slate-900">
              {pageTitle}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/settings"
              title="Change workspace environment label"
              className="hidden transition hover:opacity-80 sm:inline-flex"
            >
              <EnvironmentTypeBadge type={settings.environment} />
            </Link>

            {user && (
              <div className="flex items-center gap-2.5 border-l border-slate-200/80 pl-3">
                <div className="hidden text-right lg:block">
                  <p className="text-xs font-semibold leading-none text-slate-800">
                    {user.fullName}
                  </p>
                  <div className="mt-1">
                    <RoleBadge role={user.role} />
                  </div>
                </div>

                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-sm shadow-blue-600/20"
                  title={`${user.fullName} (${user.role})`}
                >
                  {getUserInitials(user.fullName)}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
