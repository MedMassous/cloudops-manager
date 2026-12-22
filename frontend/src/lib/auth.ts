export type UserRole = "ADMIN" | "DEVOPS" | "VIEWER";

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
};

export type WorkspaceEnvironment = "Development" | "Staging" | "Production";

export type WorkspaceSettings = {
  monitoring: boolean;
  alerting: boolean;
  environment: WorkspaceEnvironment;
};

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  monitoring: true,
  alerting: true,
  environment: "Development",
};

export const SETTINGS_STORAGE_KEY = "cloudopsSettings";
export const SETTINGS_UPDATED_EVENT = "cloudops:settings-updated";

export function getStoredUser(): SessionUser | null {
  if (typeof window === "undefined") return null;

  const raw = localStorage.getItem("user");
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<SessionUser>;
    if (!parsed || typeof parsed !== "object" || !parsed.role) return null;
    return {
      id: typeof parsed.id === "string" ? parsed.id : "",
      email: typeof parsed.email === "string" ? parsed.email : "",
      fullName: typeof parsed.fullName === "string" ? parsed.fullName : "User",
      role: parsed.role,
    };
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("accessToken");
  localStorage.removeItem("user");
}

export function getUserInitials(fullName: string | undefined | null): string {
  const cleaned = (fullName || "").trim();
  if (!cleaned) return "CM";

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function canManageResources(role: UserRole | string | null | undefined): boolean {
  return role === "ADMIN" || role === "DEVOPS";
}

export function canDeleteResources(role: UserRole | string | null | undefined): boolean {
  return role === "ADMIN";
}

const VALID_ENVIRONMENTS: WorkspaceEnvironment[] = [
  "Development",
  "Staging",
  "Production",
];

export function getStoredSettings(): WorkspaceSettings {
  if (typeof window === "undefined") return DEFAULT_WORKSPACE_SETTINGS;

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE_SETTINGS;

    const parsed = JSON.parse(raw) as Partial<WorkspaceSettings>;
    return {
      monitoring:
        typeof parsed.monitoring === "boolean"
          ? parsed.monitoring
          : DEFAULT_WORKSPACE_SETTINGS.monitoring,
      alerting:
        typeof parsed.alerting === "boolean"
          ? parsed.alerting
          : DEFAULT_WORKSPACE_SETTINGS.alerting,
      environment:
        parsed.environment && VALID_ENVIRONMENTS.includes(parsed.environment)
          ? parsed.environment
          : DEFAULT_WORKSPACE_SETTINGS.environment,
    };
  } catch {
    return DEFAULT_WORKSPACE_SETTINGS;
  }
}

export function saveStoredSettings(settings: WorkspaceSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(
    new CustomEvent<WorkspaceSettings>(SETTINGS_UPDATED_EVENT, {
      detail: settings,
    })
  );
}
