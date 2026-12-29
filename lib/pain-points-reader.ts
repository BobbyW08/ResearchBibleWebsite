import { getStrapiClient, logStrapiError } from "@/lib/strapi-client";
import { resolvePainPointIcon } from "@/lib/pain-point-icons";
import type { StrapiBlocksNode } from "@/lib/migration/lexical-to-strapi-blocks";
import type {
  AwarenessModule,
  ContentBlock,
  HelpEntry,
  PainPointTopic,
} from "@/lib/pain-points";

// Convert Strapi Blocks-format rich text into the ContentBlock[] shape
// expected by the existing rendering components (lib/pain-points.ts's
// ContentBlock - {kind: "p"|"stat"|"list", html|items} - a name that has
// historically also been used for a differently-shaped type elsewhere in
// this codebase). Replaces the old lexicalToContentBlocks, which had no
// callers left once pain-points-reader.ts stopped reading Payload's Lexical
// JSON.
//
// Handles the "paragraph" and "list" node types, which are all this content
// uses (Deep Dive bodies use more, but render through <BlocksRenderer> and
// never reach this function); any other node type degrades to a single
// paragraph made of
// its concatenated text, the same fallback the old converter used for
// unrecognized Lexical node types.
export function strapiBlocksToContentBlocks(
  blocks: StrapiBlocksNode[] | null | undefined,
): ContentBlock[] {
  if (!blocks || !Array.isArray(blocks)) return [];

  const result: ContentBlock[] = [];
  for (const node of blocks as (StrapiBlocksNode | { type?: string; children?: unknown[] })[]) {
    if (node.type === "list") {
      const listNode = node as Extract<StrapiBlocksNode, { type: "list" }>;
      const items = (listNode.children ?? []).map((li) =>
        ((li.children ?? []) as { text?: string }[]).map((t) => t.text ?? "").join(""),
      );
      const nonEmpty = items.filter((s) => s.length > 0);
      if (nonEmpty.length > 0) result.push({ kind: "list", items: nonEmpty });
    } else if (node.type === "paragraph") {
      const paragraphNode = node as Extract<StrapiBlocksNode, { type: "paragraph" }>;
      const html = ((paragraphNode.children ?? []) as { text?: string }[])
        .map((c) => c.text ?? "")
        .join("");
      if (html.length > 0) result.push({ kind: "p", html });
    } else {
      // Fallback for any other Blocks node type: concatenate whatever text
      // its children carry into a single paragraph.
      const children = (node.children ?? []) as { text?: string }[];
      const html = children.map((c) => c.text ?? "").join("");
      if (html.length > 0) result.push({ kind: "p", html });
    }
  }
  return result;
}

function resolveIconSafe(name: unknown): ReturnType<typeof resolvePainPointIcon> {
  return resolvePainPointIcon(typeof name === "string" ? name : "");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPainPoint(doc: any): PainPointTopic {
  return {
    kind: "pain-point",
    slug: doc.slug ?? "",
    icon: resolveIconSafe(doc.icon),
    tag: doc.tag ?? "",
    title: doc.title ?? "",
    cardTeaser: doc.cardTeaser ?? "",
    headline: doc.headline ?? "",
    intro: doc.intro ?? "",
    featured: doc.featured ?? false,
    exampleScenario: doc.exampleScenario || undefined,
    whatHappening: strapiBlocksToContentBlocks(doc.whatHappening),
    backfires: (doc.backfires ?? []).map((b: { title: string; body: string }) => ({
      title: b.title ?? "",
      body: b.body ?? "",
    })),
    tries: (doc.tries ?? []).map((t: { title: string; details?: string; body?: string }) => ({
      title: t.title ?? "",
      body: t.details ?? t.body ?? "",
    })),
    support: doc.support ?? "",
    crisis: doc.crisis ?? false,
    deepDive:
      doc.deepDive?.href
        ? { label: doc.deepDive.label ?? "", href: doc.deepDive.href }
        : undefined,
    related: (doc.related ?? []).map((r: { label: string; href: string }) => ({
      label: r.label ?? "",
      href: r.href ?? "",
    })),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapAwarenessModule(doc: any): AwarenessModule {
  return {
    kind: "module",
    slug: doc.slug ?? "",
    icon: resolveIconSafe(doc.icon),
    tag: doc.tag ?? "",
    title: doc.title ?? "",
    cardTeaser: doc.cardTeaser ?? "",
    headline: doc.headline ?? "",
    intro: doc.intro ?? "",
    sections: (doc.sections ?? []).map((s: { heading: string; body: unknown }) => ({
      heading: s.heading ?? "",
      body: strapiBlocksToContentBlocks(s.body as StrapiBlocksNode[] | null | undefined),
    })),
    crisis: doc.crisis ?? false,
    related: (doc.related ?? []).map((r: { label: string; href: string }) => ({
      label: r.label ?? "",
      href: r.href ?? "",
    })),
  };
}

export async function getAllPainPoints(): Promise<PainPointTopic[]> {
  try {
    const docs = await getStrapiClient().find("pain-points", {
      status: "published",
      sort: "createdAt:desc",
      pagination: { pageSize: 100 },
      populate: "*",
    });
    return docs.map(mapPainPoint);
  } catch (error) {
    logStrapiError("getAllPainPoints", error);
    return [];
  }
}

// Both "modern" and "mentalhealth" have been migrated to Blog Post entries
// (/blog/modern, /blog/mentalhealth) and are retired from Pain Points. Old
// links redirect via next.config.ts; this filter keeps either slug from
// resurfacing here if its awareness-module record is ever republished.
const RETIRED_AWARENESS_MODULE_SLUGS = ["modern", "mentalhealth"];

export async function getAllAwarenessModules(): Promise<AwarenessModule[]> {
  try {
    const docs = await getStrapiClient().find("awareness-modules", {
      status: "published",
      sort: "createdAt:desc",
      pagination: { pageSize: 50 },
      populate: "*",
    });
    return docs
      .map(mapAwarenessModule)
      .filter((doc) => !RETIRED_AWARENESS_MODULE_SLUGS.includes(doc.slug));
  } catch (error) {
    logStrapiError("getAllAwarenessModules", error);
    return [];
  }
}

export async function getAllHelpEntries(): Promise<HelpEntry[]> {
  const [painPoints, awarenessModules] = await Promise.all([
    getAllPainPoints(),
    getAllAwarenessModules(),
  ]);
  return [...painPoints, ...awarenessModules];
}

export async function getFeaturedPainPoints(): Promise<PainPointTopic[]> {
  const painPoints = await getAllPainPoints();
  return painPoints.filter((topic) => topic.featured);
}

export async function getHelpEntry(slug: string): Promise<HelpEntry | undefined> {
  try {
    const ppDocs = await getStrapiClient().find("pain-points", {
      status: "published",
      filters: { slug: { $eq: slug } },
      pagination: { pageSize: 1 },
      populate: "*",
    });
    if (ppDocs.length > 0) return mapPainPoint(ppDocs[0]);

    if (RETIRED_AWARENESS_MODULE_SLUGS.includes(slug)) return undefined;

    const modDocs = await getStrapiClient().find("awareness-modules", {
      status: "published",
      filters: { slug: { $eq: slug } },
      pagination: { pageSize: 1 },
      populate: "*",
    });
    if (modDocs.length > 0) return mapAwarenessModule(modDocs[0]);

    return undefined;
  } catch (error) {
    logStrapiError(`getHelpEntry(${slug})`, error);
    return undefined;
  }
}
