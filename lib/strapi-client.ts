// Thin fetch wrapper around Strapi's REST API, replacing Payload's local API
// client (lib/payload-client.ts) for the content types in migration scope
// (Testimonials, PainPoints, AwarenessModules, DeepDives, Media, and the
// FAQ/Footer/SiteSettings/About globals).
//
// Reads STRAPI_URL and STRAPI_API_TOKEN from env, the same variable names
// used by scripts/migrate-payload-to-strapi.ts. Every call site that used
// Payload's client wraps calls in `.catch(() => null)` or
// `try { } catch { return [] }` - find/findOne throw on any failure so
// those existing patterns keep working unchanged.

export class StrapiRequestError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "StrapiRequestError";
    this.status = status;
  }
}

// Readers fall back to null/[] so a Strapi problem never breaks a page. They
// call this first, so an outage or a bad token shows up in the logs instead of
// looking the same as content that does not exist.
export function logStrapiError(context: string, error: unknown): void {
  console.error(`[strapi] ${context} failed, using fallback:`, error);
}

// Strapi's local upload provider returns site-relative URLs ("/uploads/x.jpg"),
// which next/image would resolve against this site instead of Strapi. URLs that
// are already absolute (a cloud storage provider) are returned unchanged.
export function absoluteMediaUrl(url: string, strapiUrl = process.env.STRAPI_URL): string {
  return strapiUrl ? new URL(url, strapiUrl).href : url;
}

// How long a Strapi response is reused before it is fetched again. An edit in
// Strapi therefore appears on the site within about a minute.
const REVALIDATE_SECONDS = 60;
// Give up on a slow or hung Strapi rather than holding the page open.
const REQUEST_TIMEOUT_MS = 10_000;

interface StrapiListResponse<T> {
  data: T[];
  meta: unknown;
}

interface StrapiSingleResponse<T> {
  data: T | null;
  meta: unknown;
}

// Serializes a nested params object into Strapi's bracket query-string
// format, e.g. { filters: { slug: { $eq: "x" } } } ->
// "filters[slug][$eq]=x".
function toQueryString(params: Record<string, unknown>): string {
  const pairs: string[] = [];

  function walk(prefix: string, value: unknown): void {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item, i) => walk(`${prefix}[${i}]`, item));
    } else if (typeof value === "object") {
      for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
        walk(`${prefix}[${key}]`, v);
      }
    } else {
      pairs.push(`${encodeURIComponent(prefix)}=${encodeURIComponent(String(value))}`);
    }
  }

  for (const [key, value] of Object.entries(params)) {
    walk(key, value);
  }

  return pairs.join("&");
}

interface StrapiPaginationMeta {
  pagination?: { total?: number };
}

export interface StrapiClient {
  find<T>(contentType: string, params?: Record<string, unknown>): Promise<T[]>;
  findOne<T>(contentType: string, params?: Record<string, unknown>): Promise<T | null>;
  count(contentType: string, params?: Record<string, unknown>): Promise<number>;
}

function createStrapiClient(baseUrl: string, token: string): StrapiClient {
  async function request<T>(pathSuffix: string): Promise<T> {
    const res = await fetch(`${baseUrl}${pathSuffix}`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new StrapiRequestError(
        `Strapi request failed: GET ${pathSuffix} -> ${res.status} ${text}`,
        res.status,
      );
    }
    return (await res.json()) as T;
  }

  return {
    async find<T>(contentType: string, params?: Record<string, unknown>): Promise<T[]> {
      const qs = params ? toQueryString(params) : "";
      const res = await request<StrapiListResponse<T>>(
        `/api/${contentType}${qs ? `?${qs}` : ""}`,
      );
      return res.data;
    },
    async findOne<T>(contentType: string, params?: Record<string, unknown>): Promise<T | null> {
      const qs = params ? toQueryString(params) : "";
      const res = await request<StrapiSingleResponse<T>>(
        `/api/${contentType}${qs ? `?${qs}` : ""}`,
      );
      return res.data;
    },
    // Reads the total count from Strapi's own pagination metadata instead of
    // fetching every row - callers still pass `status`/`filters` as usual,
    // this just forces pageSize to 1.
    async count(contentType: string, params?: Record<string, unknown>): Promise<number> {
      const qs = toQueryString({
        ...params,
        fields: ["id"],
        pagination: { pageSize: 1 },
      });
      const res = await request<{ meta: StrapiPaginationMeta }>(`/api/${contentType}?${qs}`);
      return res.meta?.pagination?.total ?? 0;
    },
  };
}

let cached: StrapiClient | null = null;

export function getStrapiClient(): StrapiClient {
  if (cached) return cached;

  const baseUrl = process.env.STRAPI_URL;
  const token = process.env.STRAPI_API_TOKEN;
  if (!baseUrl || !token) {
    throw new StrapiRequestError(
      "STRAPI_URL and STRAPI_API_TOKEN must be set to read from Strapi",
    );
  }

  cached = createStrapiClient(baseUrl, token);
  return cached;
}
