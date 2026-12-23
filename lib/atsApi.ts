/**
 * ATS REST client for the VoloSync Django backend (mounted under /api/ats).
 *
 * Every response uses the project envelope: {"data": …} on success and
 * {"errors": {…}} on failure, so this helper unwraps `data` and turns any
 * error envelope (message-keyed or field-keyed) into a thrown Error.
 */

const ATS_API_BASE = (
  process.env.NEXT_PUBLIC_ATS_API_URL || "https://volosync-backend.vercel.app/api/ats"
).replace(/\/+$/, "");

export type AtsRequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  token?: string | null;
  query?: Record<string, string | number | boolean | null | undefined>;
};

export class AtsApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AtsApiError";
    this.status = status;
  }
}

/** True when the ATS session token is missing, expired or revoked. */
export function isAtsExpiredError(err: unknown): boolean {
  return err instanceof AtsApiError && err.status === 401;
}

function firstMessage(errors: unknown): string {
  if (typeof errors === "string") return errors;
  if (Array.isArray(errors)) {
    for (const entry of errors) {
      const message = firstMessage(entry);
      if (message) return message;
    }
    return "";
  }
  if (errors && typeof errors === "object") {
    const record = errors as Record<string, unknown>;
    for (const key of ["message", "detail", "non_field_errors"]) {
      const value = record[key];
      if (typeof value === "string" && value) return value;
    }
    for (const value of Object.values(record)) {
      const message = firstMessage(value);
      if (message) return message;
    }
  }
  return "";
}

function buildUrl(path: string, query?: AtsRequestOptions["query"]): string {
  const base = `${ATS_API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  if (!query) return base;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === "") continue;
    params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${base}?${search}` : base;
}

/** GET/POST/PATCH against the ATS API and return the unwrapped `data`. */
export async function atsRequest<T>(
  path: string,
  options: AtsRequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const res = await fetch(buildUrl(path, options.query), {
    method: options.method || "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
  });

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  const payload = (json ?? {}) as { data?: unknown; errors?: unknown };
  if (!res.ok || payload.errors !== undefined) {
    const status = res.ok ? 400 : res.status;
    throw new AtsApiError(
      status,
      firstMessage(payload.errors) || `Request failed (${status}).`,
    );
  }
  return payload.data as T;
}
