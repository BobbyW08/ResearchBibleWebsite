/**
 * Converts Payload Lexical rich-text JSON into Strapi's Blocks JSON format,
 * for the one-time Payload-to-Strapi data migration
 * (scripts/migrate-payload-to-strapi.ts).
 *
 * Output shapes follow Strapi v5's own Blocks schema, confirmed against
 * Strapi's documented sample and the server-side validator that decides
 * whether a POST is accepted
 * (cms/node_modules/@strapi/core/dist/services/entity-validator/blocks-validator.js):
 *   - a nested list is a child of the parent *list*, sitting next to the
 *     list-items. It is never a child of a list-item, whose children may only
 *     be text and link nodes.
 *   - a link's children may only be text nodes, and its url must be an
 *     allowed absolute, root-relative or fragment URL.
 *   - there is no line-break node; a "\n" inside a text node is rendered as
 *     <br> by @strapi/blocks-react-renderer.
 *   - there is no divider node.
 *
 * Anything that cannot be carried over exactly is passed to `onIssue`, so the
 * migration script can log it. Nothing is lost silently.
 */

export interface StrapiTextNode {
  type: "text";
  text: string;
  bold?: true;
  italic?: true;
  underline?: true;
  strikethrough?: true;
  code?: true;
}

export interface StrapiLinkNode {
  type: "link";
  url: string;
  children: StrapiTextNode[];
}

export type StrapiInlineNode = StrapiTextNode | StrapiLinkNode;

export interface StrapiListItemNode {
  type: "list-item";
  children: StrapiInlineNode[];
}

export interface StrapiListNode {
  type: "list";
  format: "ordered" | "unordered";
  /** Set on nested lists only, as Strapi's own editor does. */
  indentLevel?: number;
  children: (StrapiListItemNode | StrapiListNode)[];
}

export type StrapiBlocksNode =
  | { type: "paragraph"; children: StrapiInlineNode[] }
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; children: StrapiInlineNode[] }
  | { type: "quote"; children: StrapiInlineNode[] }
  | StrapiListNode;

export interface ConversionIssue {
  /** The Lexical node type, or a "type:detail" label for a lost property. */
  type: string;
  /** What the converter did instead. */
  detail: string;
}

export interface ConvertOptions {
  onIssue?: (issue: ConversionIssue) => void;
}

type Report = (type: string, detail: string) => void;

interface LexicalNode {
  type?: string;
  text?: string;
  format?: number | string;
  tag?: string;
  listType?: string;
  start?: number;
  url?: string;
  fields?: { url?: string; linkType?: string };
  children?: LexicalNode[];
}

type TextMarks = Omit<StrapiTextNode, "type" | "text">;

// Lexical's text-format bitmask, from node_modules/lexical (LexicalConstants).
// Note that strikethrough comes before underline.
const FORMAT_BITS = [
  [1 << 0, "bold"],
  [1 << 1, "italic"],
  [1 << 2, "strikethrough"],
  [1 << 3, "underline"],
  [1 << 4, "code"],
] as const;
const SUPPORTED_FORMATS = FORMAT_BITS.reduce((mask, [bit]) => mask | bit, 0);

const MARK_NAMES = FORMAT_BITS.map(([, name]) => name);

const ALLOWED_LINK_PROTOCOLS = new Set(["http:", "https:", "ftp:", "mailto:", "tel:"]);

// Same rule as Strapi's isValidBlocksLink (@strapi/utils blocks-link.js). One
// bad URL would make Strapi reject the whole entry, so check before sending.
function isValidStrapiLink(url: string): boolean {
  if (url === "#") return false;
  try {
    const resolved = url.startsWith("/") || url.startsWith("#") ? `https://strapi.io${url}` : url;
    return ALLOWED_LINK_PROTOCOLS.has(new URL(resolved).protocol);
  } catch {
    return false;
  }
}

function marksFor(format: LexicalNode["format"], report: Report): TextMarks {
  const marks: TextMarks = {};
  if (typeof format !== "number") return marks;
  for (const [bit, name] of FORMAT_BITS) {
    if (format & bit) marks[name] = true;
  }
  if (format & ~SUPPORTED_FORMATS) {
    report(`text:format=${format}`, "a text format with no Strapi equivalent was dropped; text kept");
  }
  return marks;
}

function sameMarks(a: StrapiTextNode, b: StrapiTextNode): boolean {
  return MARK_NAMES.every((name) => a[name] === b[name]);
}

// Appends an inline node, joining neighbouring text runs with equal formatting.
function pushInline(target: StrapiInlineNode[], node: StrapiInlineNode): void {
  if (node.type === "text") {
    if (node.text.length === 0) return;
    const last = target[target.length - 1];
    if (last?.type === "text" && sameMarks(last, node)) {
      last.text += node.text;
      return;
    }
  }
  target.push(node);
}

function convertInline(nodes: LexicalNode[], report: Report): StrapiInlineNode[] {
  const out: StrapiInlineNode[] = [];
  for (const node of nodes) {
    if (node.type === "linebreak") {
      const last = out[out.length - 1];
      if (last?.type === "text") last.text += "\n";
      else out.push({ type: "text", text: "\n" });
    } else if (typeof node.text === "string") {
      pushInline(out, { type: "text", text: node.text, ...marksFor(node.format, report) });
    } else if (node.type === "link" || node.type === "autolink") {
      const children = convertInline(node.children ?? [], report).flatMap((child) =>
        child.type === "link" ? child.children : [child],
      );
      if (children.length === 0) {
        report(node.type, "link with no text was dropped");
        continue;
      }
      // Payload stores the address under fields.url; stock Lexical uses url.
      const url = (node.fields?.url ?? node.url ?? "").trim();
      if (isValidStrapiLink(url)) {
        out.push({ type: "link", url, children });
      } else {
        report(
          node.type,
          `address "${url}" (${node.fields?.linkType ?? "custom"} link) is not usable in Strapi; link text kept as plain text`,
        );
        for (const child of children) pushInline(out, child);
      }
    } else {
      const children = convertInline(node.children ?? [], report);
      report(
        node.type ?? "(no type)",
        children.length > 0 ? "unsupported inside a text block; text kept" : "no text to carry over; dropped",
      );
      for (const child of children) pushInline(out, child);
    }
  }
  return out;
}

function convertList(node: LexicalNode, report: Report, depth = 0): StrapiListNode | null {
  const ordered = node.listType === "number";
  if (node.listType && node.listType !== "number" && node.listType !== "bullet") {
    report(`list:${node.listType}`, "converted to an unordered list");
  }
  if (ordered && node.start !== undefined && node.start !== 1) {
    report("list:start", `numbering started at ${node.start}; Strapi lists always start at 1`);
  }

  const children: StrapiListNode["children"] = [];
  for (const item of node.children ?? []) {
    // Split the item at each nested list, so text and sub-lists keep their order.
    let inline: LexicalNode[] = [];
    const flush = () => {
      const converted = convertInline(inline, report);
      if (converted.length > 0) children.push({ type: "list-item", children: converted });
      inline = [];
    };
    for (const child of item.children ?? []) {
      if (child.type === "list") {
        flush();
        const nested = convertList(child, report, depth + 1);
        if (nested) children.push(nested);
      } else {
        inline.push(child);
      }
    }
    flush();
  }
  if (children.length === 0) return null;

  return {
    type: "list",
    format: ordered ? "ordered" : "unordered",
    ...(depth > 0 ? { indentLevel: depth } : {}),
    children,
  };
}

function headingLevel(tag: string | undefined): 1 | 2 | 3 | 4 | 5 | 6 | null {
  const match = /^h([1-6])$/.exec(tag ?? "");
  return match ? (Number(match[1]) as 1 | 2 | 3 | 4 | 5 | 6) : null;
}

export function lexicalToStrapiBlocks(
  lexical: unknown,
  options: ConvertOptions = {},
): StrapiBlocksNode[] {
  const root = (lexical as { root?: LexicalNode } | null | undefined)?.root;
  if (!root?.children) return [];

  const report: Report = (type, detail) => options.onIssue?.({ type, detail });

  const blocks: StrapiBlocksNode[] = [];
  for (const node of root.children) {
    if (node.type === "list") {
      const list = convertList(node, report);
      if (list) blocks.push(list);
      continue;
    }
    if (node.type === "horizontalrule") {
      report(node.type, "Strapi Blocks has no divider; dropped (carries no text)");
      continue;
    }

    const children = convertInline(node.children ?? [], report);
    const level = node.type === "heading" ? headingLevel(node.tag) : null;
    const known = node.type === "paragraph" || node.type === "quote" || level !== null;
    if (!known) {
      report(
        node.type ?? "(no type)",
        children.length > 0 ? "unrecognized block; text kept as a plain paragraph" : "no text to carry over; dropped",
      );
    }
    if (children.length === 0) continue;

    if (level !== null) blocks.push({ type: "heading", level, children });
    else if (node.type === "quote") blocks.push({ type: "quote", children });
    else blocks.push({ type: "paragraph", children });
  }
  return blocks;
}

/** One line per distinct issue, with a count, for a migrated entry's log. */
export function summarizeIssues(issues: ConversionIssue[]): string[] {
  const counts = new Map<string, number>();
  for (const { type, detail } of issues) {
    const line = `${type}: ${detail}`;
    counts.set(line, (counts.get(line) ?? 0) + 1);
  }
  return [...counts].map(([line, count]) => (count > 1 ? `${line} (x${count})` : line));
}
