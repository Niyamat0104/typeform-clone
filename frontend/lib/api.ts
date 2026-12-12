/**
 * API client for the FastAPI backend.
 *
 * - The short-lived access token lives only in memory (never localStorage).
 * - The long-lived refresh token is an httpOnly cookie the browser sends by itself;
 *   when a call gets a 401 we refresh once and retry.
 */

const BASE = "/api/v1";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let accessToken: string | undefined;
let onAuthLost: (() => void) | undefined;
let refreshing: Promise<boolean> | null = null;

export function setAuthLostHandler(fn: () => void) {
  onAuthLost = fn;
}
export function setAccessToken(t: string | undefined) {
  accessToken = t;
}

function messageOf(body: unknown, fallback: string): string {
  const d = (body as { detail?: unknown } | null)?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d) && d.length) {
    const first = d[0] as { msg?: string; loc?: (string | number)[] };
    const msg = (first.msg ?? "").replace(/^Value error, /, "");
    const field = first.loc?.[first.loc.length - 1];
    return msg ? (typeof field === "string" && !msg.toLowerCase().includes(field) ? `${msg}` : msg) : fallback;
  }
  return fallback;
}

async function send(method: string, path: string, body: unknown, auth: boolean, keepalive = false): Promise<Response> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "include",
    keepalive,
  });
}

/** Exchange the refresh cookie for a new access token. One call at a time. */
export function refreshSession(): Promise<boolean> {
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await send("POST", "/auth/refresh", undefined, false);
        if (!res.ok) return false;
        const data = (await res.json()) as { access_token: string };
        accessToken = data.access_token;
        return true;
      } catch {
        return false;
      } finally {
        setTimeout(() => (refreshing = null), 0);
      }
    })();
  }
  return refreshing;
}

export async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  opts: { auth?: boolean; keepalive?: boolean } = {},
): Promise<T> {
  const auth = opts.auth ?? true;
  let res: Response;
  try {
    res = await send(method, path, body, auth, opts.keepalive);
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and that the backend is running.");
  }
  if (res.status === 401 && auth) {
    if (await refreshSession()) {
      res = await send(method, path, body, auth, opts.keepalive);
    } else {
      accessToken = undefined;
      onAuthLost?.();
    }
  }
  if (res.status === 204) return undefined as T;
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* no body */
  }
  if (!res.ok) throw new ApiError(res.status, messageOf(data, `Request failed (${res.status})`));
  return data as T;
}

export const api = {
  get: <T>(p: string, auth = true) => request<T>("GET", p, undefined, { auth }),
  post: <T>(p: string, b?: unknown, auth = true) => request<T>("POST", p, b ?? {}, { auth }),
  put: <T>(p: string, b: unknown, o: { auth?: boolean; keepalive?: boolean } = {}) => request<T>("PUT", p, b, o),
  patch: <T>(p: string, b: unknown) => request<T>("PATCH", p, b),
  del: <T = void>(p: string) => request<T>("DELETE", p),
};
