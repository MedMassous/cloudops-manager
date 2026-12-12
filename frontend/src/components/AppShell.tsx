
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";
import Sidebar from "./Sidebar";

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

  useEffect(() => {
    if (isLoginPage) {
      setAuthChecking(false);
      return;
    }

    const token = localStorage.getItem("accessToken");
    const savedUser = localStorage.getItem("user");

    if (!token) {
      router.replace("/login");
      return;
    }

    if (pathname === "/users") {
      try {
        const user = savedUser ? JSON.parse(savedUser) : null;

        if (user?.role !== "ADMIN") {
          router.replace("/");
          return;
        }
      } catch {
        router.replace("/login");
        return;
      }
    }

    setAuthChecking(false);
  }, [pathname, isLoginPage, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb]">
        <p className="text-sm text-slate-500">
          Checking authentication...
        </p>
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
    <div className="min-h-screen bg-[#f5f7fb] md:flex">
      <Sidebar />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur md:px-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Workspace</span>
              <ChevronRight size={13} />
              <span className="font-medium text-slate-600">
                {pageTitle}
              </span>
            </div>

            <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-900">
              {pageTitle}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-400 sm:flex">
              <Search size={15} />
              <span>CloudOps Manager</span>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700">
              CM
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
