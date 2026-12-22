import { clearSession } from "./auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

async function extractErrorMessage(response: Response): Promise<string> {
  const fallback = `API request failed (${response.status} ${response.statusText})`;

  try {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      const text = await response.text();
      return text.trim() || fallback;
    }

    const body = (await response.json()) as {
      message?: string | string[];
      error?: string;
    };

    if (Array.isArray(body.message) && body.message.length > 0) {
      return body.message.join(". ");
    }

    if (typeof body.message === "string" && body.message.trim()) {
      return body.message.trim();
    }

    if (typeof body.error === "string" && body.error.trim()) {
      return body.error.trim();
    }
  } catch {
    return fallback;
  }

  return fallback;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const message = await extractErrorMessage(response);

    if (
      response.status === 401 &&
      !endpoint.includes("/api/auth/login") &&
      typeof window !== "undefined"
    ) {
      clearSession();
      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
