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
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "StrapiRequestError";
  }
}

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

export interface StrapiClient {
  find<T>(contentType: string, params?: Record<string, unknown>): Promise<T[]>;
  findOne<T>(contentType: string, params?: Record<string, unknown>): Promise<T | null>;
}

function createStrapiClient(baseUrl: string, token: string): StrapiClient {
  async function request<T>(pathSuffix: string): Promise<T> {
    const res = await fetch(`${baseUrl}${pathSuffix}`, {
      headers: { Authorization: `Bearer ${token}` },
      // Content types and globals read on every request; this app does its
      // own ISR/caching at the route level.
      cache: "no-store",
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
