/**
 * One-time Payload (Postgres, `payload_cms` schema) -> Strapi v5 (REST API)
 * data migration for the 5 live-traffic collections (Testimonials, PainPoints,
 * AwarenessModules, DeepDives, Media) and 4 globals (FAQ, Footer, SiteSettings,
 * About). See docs/superpowers/specs/2026-12-22-payload-to-strapi-migration-design.md
 * and .superpowers/sdd/payload-to-strapi-migration-phase1/task-6-brief.md.
 *
 * Usage:
 *   npx tsx scripts/migrate-payload-to-strapi.ts --dry-run   (prints only, no writes)
 *   npx tsx scripts/migrate-payload-to-strapi.ts             (writes for real)
 *
 * Required env vars for a real (non---dry-run) run, in addition to whatever
 * payload.config.ts already needs to connect to Postgres (DATABASE_URI):
 *   STRAPI_URL        e.g. https://bwps-cms.up.railway.app
 *   STRAPI_API_TOKEN  a Strapi admin "Full access" API token
 * Optional:
 *   PAYLOAD_MEDIA_BASE_URL  base URL to fetch a payload_cms.media row's `url`
 *                           from over HTTP, used only when the file isn't
 *                           found on local disk under media/<filename> (see
 *                           downloadMediaBytes below and docs/operations/storage.md).
 *
 * This file is organized in two halves:
 *   1. Pure functions (row -> Strapi attributes shape, and dedup checks) -
 *      fully covered by scripts/migrate-payload-to-strapi.test.ts.
 *   2. main(), which does real SQL reads and real HTTP calls. It is NOT
 *      exercised by the test suite (no live DATABASE_URI/STRAPI_URL in this
 *      sandbox) and only runs when this file is executed directly, never on
 *      import, so importing the pure functions above for tests never
 *      triggers a DB or network connection.
 */

import {
  lexicalToStrapiBlocks,
  summarizeIssues,
  type ConversionIssue,
  type ConvertOptions,
} from "../lib/migration/lexical-to-strapi-blocks.ts";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

// ════════════════════════════════════════════════════════════════════════════
// Row shapes read from payload_cms.* (snake_case columns, confirmed against
// src/migrations/20261019_003046.json and src/payload/collections|globals/*).
// Child-table rows (backfires, tries, related, sections, faq items, about's
// short paragraphs) are attached as arrays by main() before a row reaches its
// mapper - the mapper itself only does shape conversion, no SQL.
// ════════════════════════════════════════════════════════════════════════════

export interface PainPointRow {
  slug: string;
  tag: string;
  title: string;
  card_teaser: string | null;
  headline: string | null;
  icon: string;
  featured: boolean | null;
  intro: string;
  example_scenario: string | null;
  what_happening: unknown;
  support: string | null;
  crisis: boolean | null;
  deep_dive_href: string | null;
  deep_dive_label: string | null;
  backfires: { title: string; body: string }[];
  tries: { title: string; details: string }[];
  related: { href: string; label: string }[];
}

export interface AwarenessModuleRow {
  slug: string;
  tag: string;
  title: string;
  card_teaser: string | null;
  headline: string | null;
  icon: string | null;
  intro: string | null;
  crisis: boolean | null;
  deep_dive_href: string | null;
  deep_dive_label: string | null;
  sections: { heading: string; body: unknown }[];
  related: { href: string; label: string }[];
}

export interface DeepDiveRow {
  slug: string;
  title: string;
  pillar: "stabilize" | "connect" | "structure" | "adapt";
  description: string | null;
  body: unknown;
  noindex: boolean | null;
}

export interface TestimonialRow {
  quote: string;
  attribution: string;
}

export interface FaqRow {
  items: { question: string; answer: string; category: string | null }[];
}

export interface FooterRow {
  tagline: string | null;
  contact_email: string | null;
  copyright_text: string | null;
}

export interface SiteSettingRow {
  substack_subdomain: string | null;
  cal_com_url: string | null;
}

export interface AboutRow {
  hero_subhead: string | null;
  credential_badge: string | null;
  photo_id: number | null;
  short_about_paragraphs: { paragraph: string }[];
  cprs_id: string | null;
  current_role: string | null;
  training: string | null;
  prior: string | null;
  also: string | null;
}

export interface MediaRow {
  id: number;
  alt: string;
  url: string | null;
  filename: string;
  mime_type: string | null;
  filesize: number | null;
}

// ════════════════════════════════════════════════════════════════════════════
// Strapi attribute shapes produced by the mappers (camelCase, matching
// cms/src/api/*/content-types/*/schema.json and cms/src/components/**).
// These are the `data` payload for a POST/PUT, not wrapped in {data: ...} -
// callers in main() do the wrapping.
// ════════════════════════════════════════════════════════════════════════════

export interface StrapiPainPoint {
  slug: string;
  tag: string;
  title: string;
  cardTeaser: string | null;
  headline: string | null;
  icon: string;
  featured: boolean;
  intro: string;
  exampleScenario: string | null;
  whatHappening: ReturnType<typeof lexicalToStrapiBlocks>;
  backfires: { title: string; body: string }[];
  tries: { title: string; details: string }[];
  support: string | null;
  crisis: boolean;
  deepDive: { href: string | null; label: string | null } | null;
  related: { href: string; label: string }[];
}

export interface StrapiAwarenessModule {
  slug: string;
  tag: string;
  title: string;
  cardTeaser: string | null;
  headline: string | null;
  icon: string | null;
  intro: string | null;
  sections: { heading: string; body: ReturnType<typeof lexicalToStrapiBlocks> }[];
  crisis: boolean;
  deepDive: { href: string | null; label: string | null } | null;
  related: { href: string; label: string }[];
}

export interface StrapiDeepDive {
  slug: string;
  title: string;
  pillar: "stabilize" | "connect" | "structure" | "adapt";
  description: string | null;
  body: ReturnType<typeof lexicalToStrapiBlocks>;
  noindex: boolean;
}

export interface StrapiTestimonial {
  quote: string;
  attribution: string;
}

export interface StrapiFaq {
  items: { question: string; answer: string; category: string | null }[];
}

export interface StrapiFooter {
  tagline: string | null;
  contactEmail: string | null;
  copyrightText: string | null;
}

export interface StrapiSiteSetting {
  substackSubdomain: string | null;
  calComUrl: string | null;
}

export interface StrapiAbout {
  heroSubhead: string | null;
  credentialBadge: string | null;
  photo: number | null;
  shortAboutParagraphs: { paragraph: string }[];
  cprsId: string | null;
  currentRole: string | null;
  training: string | null;
  prior: string | null;
  also: string | null;
}

// ════════════════════════════════════════════════════════════════════════════
// Pure mappers
// ════════════════════════════════════════════════════════════════════════════

export function mapPainPointRow(row: PainPointRow, options?: ConvertOptions): StrapiPainPoint {
  return {
    slug: row.slug,
    tag: row.tag,
    title: row.title,
    cardTeaser: row.card_teaser ?? null,
    headline: row.headline ?? null,
    icon: row.icon,
    featured: row.featured ?? false,
    intro: row.intro,
    exampleScenario: row.example_scenario ?? null,
    whatHappening: lexicalToStrapiBlocks(row.what_happening, options),
    backfires: (row.backfires ?? []).map((b) => ({ title: b.title, body: b.body })),
    tries: (row.tries ?? []).map((t) => ({ title: t.title, details: t.details })),
    support: row.support ?? null,
    crisis: row.crisis ?? false,
    deepDive: row.deep_dive_href
      ? { href: row.deep_dive_href, label: row.deep_dive_label ?? null }
      : null,
    related: (row.related ?? []).map((r) => ({ href: r.href, label: r.label })),
  };
}

export function mapAwarenessModuleRow(
  row: AwarenessModuleRow,
  options?: ConvertOptions,
): StrapiAwarenessModule {
  return {
    slug: row.slug,
    tag: row.tag,
    title: row.title,
    cardTeaser: row.card_teaser ?? null,
    headline: row.headline ?? null,
    icon: row.icon ?? null,
    intro: row.intro ?? null,
    sections: (row.sections ?? []).map((s) => ({
      heading: s.heading,
      body: lexicalToStrapiBlocks(s.body, options),
    })),
    crisis: row.crisis ?? false,
    deepDive: row.deep_dive_href
      ? { href: row.deep_dive_href, label: row.deep_dive_label ?? null }
      : null,
    related: (row.related ?? []).map((r) => ({ href: r.href, label: r.label })),
  };
}

export function mapDeepDiveRow(row: DeepDiveRow, options?: ConvertOptions): StrapiDeepDive {
  return {
    slug: row.slug,
    title: row.title,
    pillar: row.pillar,
    description: row.description ?? null,
    body: lexicalToStrapiBlocks(row.body, options),
    noindex: row.noindex ?? false,
  };
}

export function mapTestimonialRow(row: TestimonialRow): StrapiTestimonial {
  return {
    quote: row.quote,
    attribution: row.attribution,
  };
}

export function mapFaqRow(row: FaqRow): StrapiFaq {
  return {
    items: (row.items ?? []).map((i) => ({
      question: i.question,
      answer: i.answer,
      category: i.category ?? null,
    })),
  };
}

export function mapFooterRow(row: FooterRow): StrapiFooter {
  return {
    tagline: row.tagline ?? null,
    contactEmail: row.contact_email ?? null,
    copyrightText: row.copyright_text ?? null,
  };
}

export function mapSiteSettingRow(row: SiteSettingRow): StrapiSiteSetting {
  return {
    substackSubdomain: row.substack_subdomain ?? null,
    calComUrl: row.cal_com_url ?? null,
  };
}

export function mapAboutRow(row: AboutRow, mediaIdMap: Record<number, number>): StrapiAbout {
  return {
    heroSubhead: row.hero_subhead ?? null,
    credentialBadge: row.credential_badge ?? null,
    photo: row.photo_id != null ? (mediaIdMap[row.photo_id] ?? null) : null,
    shortAboutParagraphs: (row.short_about_paragraphs ?? []).map((p) => ({
      paragraph: p.paragraph,
    })),
    cprsId: row.cprs_id ?? null,
    currentRole: row.current_role ?? null,
    training: row.training ?? null,
    prior: row.prior ?? null,
    also: row.also ?? null,
  };
}

/**
 * About is a single type, so once it exists a re-run skips it. Creating it
 * without a photo that Payload does have would therefore make the missing
 * photo permanent. Fail instead: nothing is written, and the next run retries
 * the photo and the whole entry together.
 */
export function assertAboutPhotoMigrated(
  row: Pick<AboutRow, "photo_id">,
  mediaIdMap: Record<number, number>,
): void {
  if (row.photo_id != null && mediaIdMap[row.photo_id] === undefined) {
    throw new Error(
      `About's photo (Payload media id ${row.photo_id}) has not been migrated, so About was not created. ` +
        "Fix the Media failure above and re-run.",
    );
  }
}

// ════════════════════════════════════════════════════════════════════════════
// Idempotency checks
// ════════════════════════════════════════════════════════════════════════════

/**
 * Natural-key dedup for PainPoints / AwarenessModules / DeepDives: slug.
 */
export function isAlreadyMigrated(
  existingEntries: { slug?: string | null }[],
  slug: string,
): boolean {
  return existingEntries.some((entry) => entry.slug === slug);
}

/**
 * Testimonials have no slug, so the brief's stated natural key is an
 * attribution+quote hash. Exposed separately (rather than overloading
 * isAlreadyMigrated) so each natural key has its own obviously-named check.
 */
export function testimonialDedupeKey(attribution: string, quote: string): string {
  return createHash("sha256").update(`${attribution}\u0000${quote}`).digest("hex");
}

export function isTestimonialAlreadyMigrated(
  existingEntries: { attribution?: string | null; quote?: string | null }[],
  attribution: string,
  quote: string,
): boolean {
  const key = testimonialDedupeKey(attribution, quote);
  return existingEntries.some(
    (entry) => testimonialDedupeKey(entry.attribution ?? "", entry.quote ?? "") === key,
  );
}

/**
 * Globals (FAQ/Footer/SiteSettings/About) are Strapi single types: there is
 * at most one entry, so "already migrated" just means Strapi's GET for that
 * single type returned a document rather than null.
 */
export function isGlobalAlreadyMigrated(existingSingleTypeData: unknown): boolean {
  return existingSingleTypeData !== null && existingSingleTypeData !== undefined;
}

/** A non-2xx response from Strapi, keeping the status so callers can branch on it. */
export class StrapiHttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "StrapiHttpError";
    this.status = status;
  }
}

/**
 * Reads a single type, returning null when it has no entry yet. Strapi
 * answers 404 for an empty single type (not 200 with data: null), which on a
 * fresh instance is every global. Any other failure still throws.
 */
export async function readSingleType<T>(
  fetchJson: (path: string) => Promise<{ data: T | null }>,
  singularApiId: string,
): Promise<T | null> {
  try {
    return (await fetchJson(`/api/${singularApiId}`)).data;
  } catch (err) {
    if (err instanceof StrapiHttpError && err.status === 404) return null;
    throw err;
  }
}

// ════════════════════════════════════════════════════════════════════════════
// Per-item outcome tracking, so one bad row (or one bad Media file) can't
// abort the rest of a real migration run. Each section of main() below
// processes its items in its own try/catch loop and records an Outcome per
// item; failures are logged and skipped, never thrown past the loop. This
// summarizer is a pure function and is covered by
// scripts/migrate-payload-to-strapi.test.ts; the try/catch wiring around it
// inside main() is not independently unit-testable without a live run (same
// caveat as the rest of main()).
// ════════════════════════════════════════════════════════════════════════════

export interface Outcome {
  label: string;
  status: "created" | "skipped" | "failed";
  error?: string;
}

export function summarizeOutcomes(sectionName: string, outcomes: Outcome[]): string {
  const created = outcomes.filter((o) => o.status === "created").length;
  const skipped = outcomes.filter((o) => o.status === "skipped").length;
  const failed = outcomes.filter((o) => o.status === "failed");
  let summary = `${sectionName}: ${created} created, ${skipped} already migrated, ${failed.length} failed`;
  if (failed.length > 0) {
    summary += `\n  Failed: ${failed.map((o) => `${o.label} (${o.error})`).join(", ")}`;
  }
  return summary;
}

/** Drives the exit code: a partly failed migration must not exit 0. */
export function hasFailures(outcomes: Outcome[]): boolean {
  return outcomes.some((o) => o.status === "failed");
}

// ════════════════════════════════════════════════════════════════════════════
// main() - real SQL reads + real HTTP calls. Not exercised by the test suite.
// ════════════════════════════════════════════════════════════════════════════

interface StrapiListResponse<T> {
  data: T[];
  meta?: { pagination?: { page: number; pageCount: number; total: number } };
}

interface StrapiSingleResponse<T> {
  data: T | null;
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");

  const strapiUrl = process.env.STRAPI_URL;
  const strapiToken = process.env.STRAPI_API_TOKEN;
  const mediaBaseUrl = process.env.PAYLOAD_MEDIA_BASE_URL;

  if (!dryRun && (!strapiUrl || !strapiToken)) {
    throw new Error(
      "STRAPI_URL and STRAPI_API_TOKEN are required for a real run. Pass --dry-run to preview without them.",
    );
  }

  // Dynamic imports: keep the top of this module side-effect-free so tests
  // can import the pure functions above without pulling in Payload's runtime
  // or opening any DB/HTTP connection.
  const { getPayload } = await import("payload");
  const configPromise = (await import("../payload.config.ts")).default;
  const { sql } = await import("@payloadcms/db-postgres");
  const fs = await import("node:fs/promises");
  const path = await import("node:path");

  const haveStrapiCreds = Boolean(strapiUrl && strapiToken);

  async function strapiFetch<T>(
    pathSuffix: string,
    init?: { method?: string; body?: BodyInit; isJson?: boolean },
  ): Promise<T> {
    if (!strapiUrl || !strapiToken) {
      throw new Error("strapiFetch called without STRAPI_URL/STRAPI_API_TOKEN configured");
    }
    const headers: Record<string, string> = { Authorization: `Bearer ${strapiToken}` };
    if (init?.isJson !== false && init?.body) headers["Content-Type"] = "application/json";
    const res = await fetch(`${strapiUrl}${pathSuffix}`, {
      method: init?.method ?? "GET",
      headers,
      body: init?.body,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new StrapiHttpError(
        `Strapi request failed: ${init?.method ?? "GET"} ${pathSuffix} -> ${res.status} ${text}`,
        res.status,
      );
    }
    return (await res.json()) as T;
  }

  async function fetchExistingList(pluralApiId: string): Promise<{ slug?: string }[]> {
    if (!haveStrapiCreds) return [];
    const res = await strapiFetch<StrapiListResponse<{ slug?: string }>>(
      `/api/${pluralApiId}?pagination[pageSize]=200`,
    );
    return res.data;
  }

  async function fetchExistingSingle<T>(singularApiId: string): Promise<T | null> {
    if (!haveStrapiCreds) return null;
    return readSingleType<T>((p) => strapiFetch<StrapiSingleResponse<T>>(p), singularApiId);
  }

  // ── Payload DB connection (reuses payload.config.ts's existing adapter,
  // which already reads DATABASE_URI - see CLAUDE.md "DATABASE_URI is the
  // only database connection variable") ───────────────────────────────────
  const payload = await getPayload({ config: configPromise });
  // @payloadcms/db-postgres exposes the live Drizzle instance at `.drizzle`,
  // the same object migrations receive as `db` in `up({ db })` - see
  // node_modules/@payloadcms/db-postgres/dist/types.d.ts (`drizzle: Drizzle`).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (payload.db as any).drizzle as { execute: (q: unknown) => Promise<{ rows: unknown[] }> };

  async function selectChildren<T>(table: string, parentId: number): Promise<T[]> {
    const { rows } = await db.execute(
      sql`SELECT * FROM payload_cms.${sql.raw(table)} WHERE _parent_id = ${parentId} ORDER BY _order ASC`,
    );
    return rows as T[];
  }

  const allSectionSummaries: string[] = [];
  const allOutcomes: Outcome[] = [];

  // Collects rich-text conversion issues for one entry, and logs them grouped.
  function trackIssues(entryLabel: string) {
    const issues: ConversionIssue[] = [];
    return {
      onIssue: (issue: ConversionIssue) => issues.push(issue),
      log: () => {
        for (const line of summarizeIssues(issues)) {
          console.warn(`[rich text] ${entryLabel}: ${line}`);
        }
      },
    };
  }

  // Every collection is read oldest first, so entries are created in Strapi in
  // the order they were created in Payload. The site's readers sort by
  // createdAt:desc, which then matches Payload's default newest-first order.

  // ── PainPoints ───────────────────────────────────────────────────────────
  {
    const { rows } = await db.execute(
      sql`SELECT * FROM payload_cms.pain_points WHERE _status = 'published' ORDER BY created_at ASC, id ASC`,
    );
    const existing = await fetchExistingList("pain-points");
    const outcomes: Outcome[] = [];
    for (const raw of rows as (PainPointRow & { id: number })[]) {
      try {
        if (isAlreadyMigrated(existing, raw.slug)) {
          outcomes.push({ label: raw.slug, status: "skipped" });
          continue;
        }
        const composite: PainPointRow = {
          ...raw,
          backfires: await selectChildren("pain_points_backfires", raw.id),
          tries: await selectChildren("pain_points_tries", raw.id),
          related: await selectChildren("pain_points_related", raw.id),
        };
        const tracker = trackIssues(`pain-point "${raw.slug}"`);
        const mapped = mapPainPointRow(composite, tracker);
        tracker.log();
        if (dryRun) {
          console.log(`[dry-run] would create pain-point "${mapped.slug}"`, mapped);
        } else {
          await strapiFetch("/api/pain-points", {
            method: "POST",
            body: JSON.stringify({ data: mapped }),
          });
        }
        outcomes.push({ label: raw.slug, status: "created" });
      } catch (err) {
        console.error(`PainPoints: row "${raw.slug}" failed, continuing with the rest`, err);
        outcomes.push({ label: raw.slug, status: "failed", error: String(err) });
      }
    }
    const summary = summarizeOutcomes("PainPoints", outcomes);
    console.log(summary);
    allSectionSummaries.push(summary);
    allOutcomes.push(...outcomes);
  }

  // ── AwarenessModules ─────────────────────────────────────────────────────
  {
    const { rows } = await db.execute(
      sql`SELECT * FROM payload_cms.awareness_modules WHERE _status = 'published' ORDER BY created_at ASC, id ASC`,
    );
    const existing = await fetchExistingList("awareness-modules");
    const outcomes: Outcome[] = [];
    for (const raw of rows as (AwarenessModuleRow & { id: number })[]) {
      try {
        if (isAlreadyMigrated(existing, raw.slug)) {
          outcomes.push({ label: raw.slug, status: "skipped" });
          continue;
        }
        const composite: AwarenessModuleRow = {
          ...raw,
          sections: await selectChildren("awareness_modules_sections", raw.id),
          related: await selectChildren("awareness_modules_related", raw.id),
        };
        const tracker = trackIssues(`awareness-module "${raw.slug}"`);
        const mapped = mapAwarenessModuleRow(composite, tracker);
        tracker.log();
        if (dryRun) {
          console.log(`[dry-run] would create awareness-module "${mapped.slug}"`, mapped);
        } else {
          await strapiFetch("/api/awareness-modules", {
            method: "POST",
            body: JSON.stringify({ data: mapped }),
          });
        }
        outcomes.push({ label: raw.slug, status: "created" });
      } catch (err) {
        console.error(`AwarenessModules: row "${raw.slug}" failed, continuing with the rest`, err);
        outcomes.push({ label: raw.slug, status: "failed", error: String(err) });
      }
    }
    const summary = summarizeOutcomes("AwarenessModules", outcomes);
    console.log(summary);
    allSectionSummaries.push(summary);
    allOutcomes.push(...outcomes);
  }

  // ── DeepDives ────────────────────────────────────────────────────────────
  {
    const { rows } = await db.execute(
      sql`SELECT * FROM payload_cms.deep_dives WHERE _status = 'published' ORDER BY created_at ASC, id ASC`,
    );
    const existing = await fetchExistingList("deep-dives");
    const outcomes: Outcome[] = [];
    for (const raw of rows as DeepDiveRow[]) {
      try {
        if (isAlreadyMigrated(existing, raw.slug)) {
          outcomes.push({ label: raw.slug, status: "skipped" });
          continue;
        }
        const tracker = trackIssues(`deep-dive "${raw.slug}"`);
        const mapped = mapDeepDiveRow(raw, tracker);
        tracker.log();
        if (dryRun) {
          console.log(`[dry-run] would create deep-dive "${mapped.slug}"`, mapped);
        } else {
          await strapiFetch("/api/deep-dives", {
            method: "POST",
            body: JSON.stringify({ data: mapped }),
          });
        }
        outcomes.push({ label: raw.slug, status: "created" });
      } catch (err) {
        console.error(`DeepDives: row "${raw.slug}" failed, continuing with the rest`, err);
        outcomes.push({ label: raw.slug, status: "failed", error: String(err) });
      }
    }
    const summary = summarizeOutcomes("DeepDives", outcomes);
    console.log(summary);
    allSectionSummaries.push(summary);
    allOutcomes.push(...outcomes);
  }

  // ── Testimonials ─────────────────────────────────────────────────────────
  {
    const { rows } = await db.execute(sql`SELECT * FROM payload_cms.testimonials ORDER BY created_at ASC, id ASC`);
    const existing = haveStrapiCreds
      ? (
          await strapiFetch<StrapiListResponse<{ attribution?: string; quote?: string }>>(
            "/api/testimonials?pagination[pageSize]=200",
          )
        ).data
      : [];
    const outcomes: Outcome[] = [];
    for (const raw of rows as TestimonialRow[]) {
      const label = raw.attribution || "(no attribution)";
      try {
        if (isTestimonialAlreadyMigrated(existing, raw.attribution, raw.quote)) {
          outcomes.push({ label, status: "skipped" });
          continue;
        }
        const mapped = mapTestimonialRow(raw);
        if (dryRun) {
          console.log(`[dry-run] would create testimonial for "${mapped.attribution}"`, mapped);
        } else {
          await strapiFetch("/api/testimonials", {
            method: "POST",
            body: JSON.stringify({ data: mapped }),
          });
        }
        outcomes.push({ label, status: "created" });
      } catch (err) {
        console.error(`Testimonials: row "${label}" failed, continuing with the rest`, err);
        outcomes.push({ label, status: "failed", error: String(err) });
      }
    }
    const summary = summarizeOutcomes("Testimonials", outcomes);
    console.log(summary);
    allSectionSummaries.push(summary);
    allOutcomes.push(...outcomes);
  }

  // ── Media (re-uploaded via Strapi's Upload API; old id -> new id map kept
  // for About.photo relinking below). A Media item failing (e.g. the file is
  // missing from both media/ on disk and PAYLOAD_MEDIA_BASE_URL - a real
  // possibility given media/ is wiped on every Vercel redeploy, per
  // docs/operations/storage.md) must not prevent the unrelated Globals
  // below from running, so each item gets its own try/catch too. ─────────
  const mediaIdMap: Record<number, number> = {};
  {
    const { rows } = await db.execute(sql`SELECT * FROM payload_cms.media ORDER BY created_at ASC, id ASC`);
    const existingFiles = haveStrapiCreds
      ? await strapiFetch<{ id: number; name: string }[]>("/api/upload/files?pagination[pageSize]=500")
      : [];
    const outcomes: Outcome[] = [];
    for (const raw of rows as MediaRow[]) {
      try {
        const match = existingFiles.find((f) => f.name === raw.filename);
        if (match) {
          mediaIdMap[raw.id] = match.id;
          outcomes.push({ label: raw.filename, status: "skipped" });
          continue;
        }
        if (dryRun) {
          console.log(`[dry-run] would upload media "${raw.filename}" (old id ${raw.id})`);
          outcomes.push({ label: raw.filename, status: "created" });
          continue;
        }
        const bytes = await downloadMediaBytes(raw, { fs, path, mediaBaseUrl });
        const form = new FormData();
        form.append(
          "files",
          new Blob([new Uint8Array(bytes)], { type: raw.mime_type ?? "application/octet-stream" }),
          raw.filename,
        );
        form.append("fileInfo", JSON.stringify({ name: raw.filename, alternativeText: raw.alt }));
        const uploadRes = await fetch(`${strapiUrl}/api/upload`, {
          method: "POST",
          headers: { Authorization: `Bearer ${strapiToken}` },
          body: form,
        });
        if (!uploadRes.ok) {
          const text = await uploadRes.text().catch(() => "");
          throw new Error(`Media upload failed for "${raw.filename}": ${uploadRes.status} ${text}`);
        }
        const [uploadedFile] = (await uploadRes.json()) as { id: number }[];
        mediaIdMap[raw.id] = uploadedFile.id;
        outcomes.push({ label: raw.filename, status: "created" });
      } catch (err) {
        console.error(
          `Media: "${raw.filename}" (old id ${raw.id}) failed, continuing with the rest. ` +
            "If About.photo uses this file, About is not created either, and a later run retries both.",
          err,
        );
        outcomes.push({ label: raw.filename, status: "failed", error: String(err) });
      }
    }
    const summary = summarizeOutcomes("Media", outcomes);
    console.log(summary);
    allSectionSummaries.push(summary);
    allOutcomes.push(...outcomes);
  }

  // ── Globals ──────────────────────────────────────────────────────────────
  // Each global is independent of the others (and of every collection/Media
  // failure above) - one failing must not stop the rest from being attempted.

  async function migrateGlobal<Row, Attrs>(opts: {
    name: string;
    singularApiId: string;
    fetchRow: () => Promise<Row>;
    map: (row: Row) => Attrs;
  }): Promise<Outcome> {
    try {
      const existing = await fetchExistingSingle<Attrs>(opts.singularApiId);
      if (isGlobalAlreadyMigrated(existing)) {
        console.log(`${opts.name}: already migrated, skipping`);
        return { label: opts.name, status: "skipped" };
      }
      const row = await opts.fetchRow();
      const mapped = opts.map(row);
      if (dryRun) {
        console.log(`[dry-run] would create ${opts.name}`, mapped);
        return { label: opts.name, status: "created" };
      }
      await strapiFetch(`/api/${opts.singularApiId}`, {
        method: "PUT",
        body: JSON.stringify({ data: mapped }),
      });
      console.log(`${opts.name}: created`);
      return { label: opts.name, status: "created" };
    } catch (err) {
      console.error(`${opts.name}: failed, continuing with the rest`, err);
      return { label: opts.name, status: "failed", error: String(err) };
    }
  }

  const globalOutcomes: Outcome[] = [];

  globalOutcomes.push(
    await migrateGlobal<FaqRow, StrapiFaq>({
      name: "FAQ",
      singularApiId: "faq",
      map: mapFaqRow,
      fetchRow: async () => {
        const { rows } = await db.execute(sql`SELECT * FROM payload_cms.faq LIMIT 1`);
        const faqRow = rows[0] as { id: number } | undefined;
        const items = faqRow ? await selectChildren<FaqRow["items"][number]>("faq_items", faqRow.id) : [];
        return { items };
      },
    }),
  );

  globalOutcomes.push(
    await migrateGlobal<FooterRow, StrapiFooter>({
      name: "Footer",
      singularApiId: "footer",
      map: mapFooterRow,
      fetchRow: async () => {
        const { rows } = await db.execute(sql`SELECT * FROM payload_cms.footer LIMIT 1`);
        return rows[0] as FooterRow;
      },
    }),
  );

  globalOutcomes.push(
    await migrateGlobal<SiteSettingRow, StrapiSiteSetting>({
      name: "SiteSettings",
      singularApiId: "site-setting",
      map: mapSiteSettingRow,
      fetchRow: async () => {
        const { rows } = await db.execute(sql`SELECT * FROM payload_cms.site_settings LIMIT 1`);
        return rows[0] as SiteSettingRow;
      },
    }),
  );

  globalOutcomes.push(
    await migrateGlobal<AboutRow, StrapiAbout>({
      name: "About",
      singularApiId: "about",
      map: (row) => {
        // A dry run uploads nothing, so the id map is empty by design there.
        if (!dryRun) assertAboutPhotoMigrated(row, mediaIdMap);
        return mapAboutRow(row, mediaIdMap);
      },
      fetchRow: async () => {
        const { rows } = await db.execute(sql`SELECT * FROM payload_cms.about LIMIT 1`);
        const aboutRow = rows[0] as (AboutRow & { id: number }) | undefined;
        const shortAboutParagraphs = aboutRow
          ? await selectChildren<{ paragraph: string }>("about_short_about_paragraphs", aboutRow.id)
          : [];
        return { ...(aboutRow as AboutRow), short_about_paragraphs: shortAboutParagraphs };
      },
    }),
  );

  const globalsSummary = summarizeOutcomes("Globals", globalOutcomes);
  console.log(globalsSummary);
  allSectionSummaries.push(globalsSummary);
  allOutcomes.push(...globalOutcomes);

  console.log("\n── Migration summary ─────────────────────────────────────");
  for (const summary of allSectionSummaries) console.log(summary);
  const anyFailures = hasFailures(allOutcomes);
  // Set the code rather than calling process.exit(), which can cut off
  // console output that is still being written on Windows.
  if (anyFailures) process.exitCode = 1;
  console.log(
    dryRun
      ? `Dry run complete - no writes were made.${anyFailures ? " Some items failed, see above." : ""}`
      : anyFailures
        ? "Migration complete, with some failures above - re-run the script to retry them (already-migrated items are skipped)."
        : "Migration complete, no failures.",
  );
}

/**
 * Payload's Media collection writes to media/ at the project root
 * (docs/operations/storage.md; CLAUDE.md's Media note) and that directory is
 * NOT durable on Vercel - it's wiped on every deploy. This script therefore
 * tries the local file first (works when run from a checkout that still has
 * it, e.g. right after pulling from the environment that wrote it), and
 * falls back to fetching the file over HTTP from wherever Payload currently
 * serves it (PAYLOAD_MEDIA_BASE_URL + the row's `url` column) otherwise. One
 * of the two must work for a real run - if neither does for a given row,
 * this throws rather than silently skipping a Media file.
 */
async function downloadMediaBytes(
  row: MediaRow,
  deps: {
    fs: typeof import("node:fs/promises");
    path: typeof import("node:path");
    mediaBaseUrl: string | undefined;
  },
): Promise<Buffer> {
  const localPath = deps.path.resolve(process.cwd(), "media", row.filename);
  try {
    return await deps.fs.readFile(localPath);
  } catch {
    // fall through to HTTP fetch
  }
  if (deps.mediaBaseUrl && row.url) {
    const res = await fetch(`${deps.mediaBaseUrl}${row.url}`);
    if (res.ok) return Buffer.from(await res.arrayBuffer());
  }
  throw new Error(
    `Could not read media file "${row.filename}" from ${localPath} or via PAYLOAD_MEDIA_BASE_URL. ` +
      "Set PAYLOAD_MEDIA_BASE_URL to the site serving Payload's /media files, or run this script " +
      "from a checkout where media/ still has this file.",
  );
}

// Must use pathToFileURL. On Windows, building the URL by hand from
// process.argv[1] ("C:\dev\...") gives "c:\dev\...", which never equals
// import.meta.url ("file:///C:/dev/..."), so main() would silently never run
// and the script would exit 0 having done nothing.
const isMainModule =
  process.argv[1] != null && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
