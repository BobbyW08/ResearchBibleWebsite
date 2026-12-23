/**
 * Converts Payload Lexical rich-text JSON into Strapi's Blocks JSON format,
 * for the one-time Payload-to-Strapi data migration (Task 6).
 *
 * Mirrors the traversal logic of lib/pain-points-reader.ts's
 * lexicalToContentBlocks, but emits Strapi's Blocks node shapes instead of
 * this app's internal ContentBlock shape (which comes in two different,
 * unrelated forms elsewhere in the codebase: lib/pain-points.ts's
 * ContentBlock and lib/parent-content/frontmatter.ts's ContentBlock -
 * StrapiBlocksNode is deliberately a third, separate type, used only by the
 * migration script and by Tasks 7/9's own small converters).
 */

export type StrapiBlocksNode =
  | { type: "paragraph"; children: { type: "text"; text: string }[] }
  | {
      type: "list";
      format: "unordered";
      children: { type: "list-item"; children: { type: "text"; text: string }[] }[];
    };

export function lexicalToStrapiBlocks(lexical: unknown): StrapiBlocksNode[] {
  const root = (lexical as { root?: { children?: unknown[] } })?.root;
  if (!root?.children) return [];

  const blocks: StrapiBlocksNode[] = [];
  for (const node of root.children as { type?: string; children?: unknown[] }[]) {
    if (node.type === "list") {
      const items = (node.children ?? []).map((li) => {
        const listItem = li as { children?: { text?: string }[] };
        return (listItem.children ?? []).map((t) => t.text ?? "").join("");
      });
      const nonEmpty = items.filter((s) => s.length > 0);
      if (nonEmpty.length > 0) {
        blocks.push({
          type: "list",
          format: "unordered",
          children: nonEmpty.map((text) => ({
            type: "list-item",
            children: [{ type: "text", text }],
          })),
        });
      }
    } else {
      const children = (node.children ?? []) as { text?: string }[];
      const text = children.map((c) => c.text ?? "").join("");
      if (text.length > 0) {
        blocks.push({ type: "paragraph", children: [{ type: "text", text }] });
      }
    }
  }
  return blocks;
}
