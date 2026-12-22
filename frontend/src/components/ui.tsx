"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, RefreshCw, X } from "lucide-react";

export const CARD_CLASS =
  "rounded-2xl border border-slate-200/80 bg-white shadow-sm";

export const INPUT_CLASS =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

export const SELECT_CLASS =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

export const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";

export const BTN_SECONDARY =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50";

export const BTN_DANGER =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50";

export function PageContainer({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto max-w-[1440px] space-y-6 pb-4 ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({
  icon: Icon,
  title,
  description,
  iconClass = "bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-600/10",
  badge,
  actions,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  iconClass?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3.5 sm:items-center">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={21} strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {title}
            </h1>
            {badge}
          </div>
          <p className="mt-0.5 text-sm text-slate-500">{description}</p>
        </div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  iconClass = "bg-blue-50 text-blue-600",
  accentClass = "bg-blue-600",
  href,
  percentage,
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon: React.ElementType;
  iconClass?: string;
  accentClass?: string;
  href?: string;
  percentage?: number;
}) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2.5 font-sans text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={20} strokeWidth={2} />
        </div>
      </div>

      {(detail || href) && (
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <p className="truncate text-xs text-slate-400">{detail}</p>
          {href && (
            <ArrowUpRight
              size={15}
              className="shrink-0 text-slate-300 transition group-hover:text-blue-600"
            />
          )}
        </div>
      )}

      {percentage !== undefined && (
        <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${accentClass}`}
            style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
          />
        </div>
      )}

      {href && (
        <div
          className={`absolute bottom-0 left-0 h-0.5 w-full ${accentClass} opacity-0 transition group-hover:opacity-100`}
        />
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`group relative overflow-hidden p-5 transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md ${CARD_CLASS}`}
      >
        {inner}
      </Link>
    );
  }

  return <div className={`relative overflow-hidden p-5 ${CARD_CLASS}`}>{inner}</div>;
}

const STATUS_MAP: Record<
  string,
  { badge: string; dot: string; label: string }
> = {
  ONLINE: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    label: "Online",
  },
  RUNNING: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    label: "Running",
  },
  RESOLVED: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    label: "Resolved",
  },
  ACTIVE_USER: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
    label: "Active",
  },
  DEGRADED: {
    badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dot: "bg-amber-500",
    label: "Degraded",
  },
  ACTIVE: {
    badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dot: "bg-amber-500",
    label: "Active",
  },
  UNKNOWN_APP: {
    badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
    dot: "bg-amber-500",
    label: "Unknown",
  },
  OFFLINE: {
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500",
    label: "Offline",
  },
  FAILED: {
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500",
    label: "Failed",
  },
  INACTIVE: {
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500",
    label: "Inactive",
  },
  STOPPED: {
    badge: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
    label: "Stopped",
  },
  UNKNOWN: {
    badge: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
    label: "Unknown",
  },
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const style = STATUS_MAP[status] || {
    badge: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
    label: status,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {label || style.label}
    </span>
  );
}

const SEVERITY_MAP: Record<string, string> = {
  CRITICAL: "bg-rose-50 text-rose-700 ring-rose-600/20",
  WARNING: "bg-amber-50 text-amber-700 ring-amber-600/20",
  INFO: "bg-blue-50 text-blue-700 ring-blue-600/20",
};

export function SeverityBadge({ severity }: { severity: string }) {
  const style =
    SEVERITY_MAP[severity] || "bg-slate-100 text-slate-600 ring-slate-500/20";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide ring-1 ring-inset ${style}`}
    >
      {severity}
    </span>
  );
}

const ROLE_MAP: Record<string, string> = {
  ADMIN: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  DEVOPS: "bg-blue-50 text-blue-700 ring-blue-600/20",
  VIEWER: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

export function RoleBadge({ role }: { role: string }) {
  const style = ROLE_MAP[role] || ROLE_MAP.VIEWER;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ring-1 ring-inset ${style}`}
    >
      {role}
    </span>
  );
}

const ENV_MAP: Record<string, { badge: string; label: string }> = {
  PRODUCTION: {
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    label: "Production",
  },
  STAGING: {
    badge: "bg-amber-50 text-amber-700 ring-amber-600/20",
    label: "Staging",
  },
  DEVELOPMENT: {
    badge: "bg-blue-50 text-blue-700 ring-blue-600/20",
    label: "Development",
  },
  TESTING: {
    badge: "bg-violet-50 text-violet-700 ring-violet-600/20",
    label: "Testing",
  },
};

export function EnvironmentTypeBadge({ type }: { type: string }) {
  const key = type.toUpperCase();
  const style = ENV_MAP[key] || {
    badge: "bg-slate-100 text-slate-600 ring-slate-500/20",
    label: type,
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.badge}`}
    >
      {style.label}
    </span>
  );
}

export function ReadOnlyBadge() {
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-500/15">
      Read-only
    </span>
  );
}

export function ErrorBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  if (!message) return null;

  return (
    <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      <AlertTriangle size={17} className="mt-0.5 shrink-0" />
      <p className="flex-1">{message}</p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="rounded-lg p-1 text-rose-500 transition hover:bg-rose-100 hover:text-rose-700"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-sm text-slate-500">
      <RefreshCw size={20} className="animate-spin text-blue-600" />
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="px-5 py-16 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon size={24} strokeWidth={1.8} />
      </div>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  icon: Icon,
  onClose,
  disabled = false,
  maxWidthClass = "max-w-lg",
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ElementType;
  onClose: () => void;
  disabled?: boolean;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !disabled) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [disabled, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget && !disabled) {
          onClose();
        }
      }}
    >
      <div
        className={`my-auto w-full ${maxWidthClass} overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-950/20`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="flex items-start gap-3">
            {Icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon size={19} />
              </div>
            )}
            <div>
              <h2 className="text-base font-bold text-slate-900">{title}</h2>
              {subtitle && (
                <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={disabled}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
