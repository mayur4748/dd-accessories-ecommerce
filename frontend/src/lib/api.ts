// Typed fetch wrapper around the Express REST API.
// Handles auth header injection, JSON parsing, and error normalization.
// Backend API base resolved at runtime (local vs production). Build marker: v2.

// API base URL resolution:
// 1. Use NEXT_PUBLIC_API_URL when provided (set in Vercel / .env.local).
// 2. Otherwise, in the browser: localhost -> local backend, any other host -> production backend.
// 3. On the server (SSR/build) with no env var: default to the production backend.
const PROD_API_URL = 'https://dd-accessories-ecommerce.onrender.com/api/v1';
const DEV_API_URL = 'http://localhost:5000/api/v1';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined'
    ? window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? DEV_API_URL
      : PROD_API_URL
    : PROD_API_URL);

const ACCESS_TOKEN_KEY = 'dd_access_token';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
  else window.localStorage.removeItem(ACCESS_TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
  // server-side fetch cache control
  next?: NextFetchRequestConfig;
}

// --- Silent access-token refresh ---------------------------------------
// The access token is short-lived (15m). When a request comes back 401, we
// transparently refresh it using the httpOnly refresh cookie and retry once,
// so sessions don't break mid-use. Concurrent 401s share one refresh call.
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    if (!res.ok) return null;
    const payload = await res.json().catch(() => null);
    const token = (payload?.data?.accessToken as string | undefined) ?? null;
    setAccessToken(token);
    return token;
  } catch {
    return null;
  }
}

function getFreshToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// Performs a fetch with the bearer token attached. On a 401 for an authed
// request, refreshes the token once and retries. Returns the raw Response.
async function apiFetch(path: string, init: RequestInit, auth: boolean): Promise<Response> {
  const build = (token: string | null): RequestInit => {
    const headers = new Headers(init.headers as HeadersInit);
    if (auth && token) headers.set('Authorization', `Bearer ${token}`);
    return { ...init, headers, credentials: 'include' };
  };

  let res = await fetch(`${API_URL}${path}`, build(auth ? getAccessToken() : null));

  if (res.status === 401 && auth && typeof window !== 'undefined') {
    const token = await getFreshToken();
    if (token) {
      res = await fetch(`${API_URL}${path}`, build(token));
    } else {
      setAccessToken(null);
    }
  }

  return res;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = true, headers, ...rest } = options;

  const res = await apiFetch(
    path,
    {
      ...rest,
      headers: { 'Content-Type': 'application/json', ...(headers as Record<string, string>) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    auth
  );

  let payload: any = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!res.ok) {
    const message = payload?.error?.message || res.statusText || 'Request failed';
    throw new ApiError(res.status, message, payload?.error?.details);
  }

  return payload?.data as T;
}

// Returns both data and meta (for paginated endpoints).
async function requestWithMeta<T>(
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; meta: any }> {
  const { body, auth = true, headers, ...rest } = options;

  const res = await apiFetch(
    path,
    {
      ...rest,
      headers: { 'Content-Type': 'application/json', ...(headers as Record<string, string>) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
    auth
  );

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, payload?.error?.message || 'Request failed', payload?.error?.details);
  }
  return { data: payload?.data as T, meta: payload?.meta };
}

// Multipart upload — do NOT set Content-Type (the browser adds the boundary).
async function upload<T>(path: string, formData: FormData): Promise<T> {
  const res = await apiFetch(path, { method: 'POST', headers: {}, body: formData }, true);
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, payload?.error?.message || 'Upload failed', payload?.error?.details);
  }
  return payload?.data as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'GET' }),
  getWithMeta: <T>(path: string, options?: RequestOptions) =>
    requestWithMeta<T>(path, { ...options, method: 'GET' }),
  upload,
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: 'PATCH', body }),
  del: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'DELETE' }),
};

export { API_URL };
