/**
 * Pure (no React/JSX imports) marker-injection logic for the ADHD deep dive's
 * [COMPONENT: X] markers, operating on Strapi Blocks JSON instead of the
 * Lexical AST this used to walk. Kept dependency-free so it can be exercised
 * directly by Node's test runner (which does not transform JSX), with
 * lib/adhd-content.ts supplying the real component lookup and wrapping this
 * in the `injectAdhComponents` name the page files import.
 */

import type { StrapiBlocksNode } from "@/lib/migration/lexical-to-strapi-blocks";

// A Strapi Blocks node synthesized in place of a "[COMPONENT: X]" marker
// paragraph. Not part of StrapiBlocksNode itself (that type is deliberately
// limited to the real Strapi Blocks shapes the converter emits) - this is a
// separate, local shape recognized only by the custom `blocks` renderer
// passed to <BlocksRenderer> on the two Deep Dive pages that use it.
export type AdhdMarkerNode = {
  type: "adhd-component-marker";
  markerKey: string;
  injectionIndex: number;
  children: never[];
};

export type AdhdInjectedNode = StrapiBlocksNode | AdhdMarkerNode;

export type Injection<T> = { key: string; Component: T };

const MARKER_RE = /^\[COMPONENT:\s*(\w+)\]$/;

function paragraphText(node: StrapiBlocksNode): string | null {
  if (node.type !== "paragraph") return null;
  // A marker is plain text. A paragraph holding a link is real content.
  if (node.children.some((c) => c.type !== "text")) return null;
  return node.children.map((c) => (c.type === "text" ? c.text : "")).join("").trim();
}

/**
 * Walks a Strapi Blocks array, replacing any paragraph block whose sole text
 * is a "[COMPONENT: ComponentName]" marker - and whose name resolves in
 * `components` - with an AdhdMarkerNode carrying an injection key. Blocks
 * with no matching marker (including a body with no markers at all) pass
 * through unchanged. Mirrors the previous Lexical-AST version's exact
 * marker-matching regex and "unknown component name -> leave node as-is"
 * fallback behavior.
 */
export function injectMarkers<T>(
  blocks: StrapiBlocksNode[] | null | undefined,
  components: Record<string, T | undefined>
): { data: AdhdInjectedNode[]; injections: Injection<T>[] } {
  const injections: Injection<T>[] = [];

  if (!Array.isArray(blocks)) {
    return { data: (blocks ?? []) as AdhdInjectedNode[], injections };
  }

  const data: AdhdInjectedNode[] = blocks.map((node, i) => {
    const text = paragraphText(node);
    if (text === null) return node;

    const match = MARKER_RE.exec(text);
    if (!match) return node;

    const componentName = match[1];
    const Component = components[componentName];
    if (!Component) return node;

    const key = `adhd-inject-${i}`;
    injections.push({ key, Component });

    const marker: AdhdMarkerNode = {
      type: "adhd-component-marker",
      markerKey: key,
      injectionIndex: injections.length - 1,
      children: [],
    };
    return marker;
  });

  return { data, injections };
}
