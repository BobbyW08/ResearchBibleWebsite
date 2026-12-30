// Extracts an in-page table of contents from a Strapi Blocks body: each
// top-level "heading" node becomes one TOC entry, with a slugified,
// de-duplicated anchor id. The same ids are assigned, in the same order,
// by the custom heading block renderer in long-guide-blocks.tsx - both
// walk doc.body left-to-right, so the Nth heading here is the Nth heading
// block renderer instantiates.
export interface TocHeading {
  id: string;
  text: string;
  level: number;
}

interface RawHeadingNode {
  type: "heading";
  level: number;
  children?: { text?: string }[];
}

function isHeadingNode(node: unknown): node is RawHeadingNode {
  return (
    typeof node === "object" &&
    node !== null &&
    (node as { type?: unknown }).type === "heading"
  );
}

function headingText(node: RawHeadingNode): string {
  return (node.children ?? []).map((c) => c.text ?? "").join("");
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section"
  );
}

export function extractHeadings(body: unknown): TocHeading[] {
  if (!Array.isArray(body)) return [];
  const seen = new Map<string, number>();
  return body.filter(isHeadingNode).map((node) => {
    const text = headingText(node);
    const base = slugify(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { id: count === 0 ? base : `${base}-${count}`, text, level: node.level };
  });
}
