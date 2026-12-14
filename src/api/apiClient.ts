const TOKEN_KEY = "freshcart_token";
const ADMIN_MODE_KEY = "freshcart_admin_session";

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string, remember = true): void {
  clearAuthToken();
  if (remember) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMIN_MODE_KEY);
  sessionStorage.removeItem(ADMIN_MODE_KEY);
}

export function setAdminSessionMode(isAdmin: boolean, remember = true): void {
  if (isAdmin) {
    if (remember) {
      localStorage.setItem(ADMIN_MODE_KEY, "true");
    } else {
      sessionStorage.setItem(ADMIN_MODE_KEY, "true");
    }
  } else {
    localStorage.removeItem(ADMIN_MODE_KEY);
    sessionStorage.removeItem(ADMIN_MODE_KEY);
  }
}

export function isAdminSessionMode(): boolean {
  return (
    localStorage.getItem(ADMIN_MODE_KEY) === "true" ||
    sessionStorage.getItem(ADMIN_MODE_KEY) === "true"
  );
}

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function api<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();

  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`/api${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new ApiError(res.status, body?.message || "Something went wrong. Please try again.");
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}
