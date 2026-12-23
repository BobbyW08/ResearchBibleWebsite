import { test } from "node:test";
import assert from "node:assert";
import {
  lexicalToStrapiBlocks,
  summarizeIssues,
  type ConversionIssue,
} from "./lexical-to-strapi-blocks.ts";

test("converts a paragraph node to a Strapi Blocks paragraph", () => {
  const lexical = { root: { children: [{ type: "paragraph", children: [{ text: "Hello" }] }] } };
  assert.deepEqual(lexicalToStrapiBlocks(lexical), [
    { type: "paragraph", children: [{ type: "text", text: "Hello" }] },
  ]);
});

test("converts a list node to a Strapi Blocks list", () => {
  const lexical = {
    root: {
      children: [
        { type: "list", children: [
          { children: [{ text: "First" }] },
          { children: [{ text: "Second" }] },
        ] },
      ],
    },
  };
  assert.deepEqual(lexicalToStrapiBlocks(lexical), [
    { type: "list", format: "unordered", children: [
      { type: "list-item", children: [{ type: "text", text: "First" }] },
      { type: "list-item", children: [{ type: "text", text: "Second" }] },
    ] },
  ]);
});

test("returns an empty array for a body with no children", () => {
  assert.deepEqual(lexicalToStrapiBlocks({ root: {} }), []);
});

test("falls back to a plain paragraph for an unhandled node kind", () => {
  const lexical = { root: { children: [{ type: "heading", children: [{ text: "Odd one" }] }] } };
  assert.deepEqual(lexicalToStrapiBlocks(lexical), [
    { type: "paragraph", children: [{ type: "text", text: "Odd one" }] },
  ]);
});

// ── Deep Dive content: fixtures below use the serialized shape Payload's
// convertMarkdownToLexical produces (type/format/tag/listType/fields) ────────

const text = (value: string, format = 0) => ({
  type: "text",
  text: value,
  format,
  detail: 0,
  mode: "normal",
  style: "",
  version: 1,
});
const doc = (...children: unknown[]) => ({ root: { type: "root", children } });
const paragraph = (...children: unknown[]) => ({ type: "paragraph", children });
const link = (fields: Record<string, unknown>, ...children: unknown[]) => ({
  type: "link",
  fields,
  children,
});
const item = (...children: unknown[]) => ({ type: "listitem", children });

function convertWithIssues(lexical: unknown) {
  const issues: ConversionIssue[] = [];
  const blocks = lexicalToStrapiBlocks(lexical, { onIssue: (issue) => issues.push(issue) });
  return { blocks, issues };
}

test("converts every heading level", () => {
  const tags = ["h1", "h2", "h3", "h4", "h5", "h6"];
  const { blocks, issues } = convertWithIssues(
    doc(...tags.map((tag) => ({ type: "heading", tag, children: [text(`Title ${tag}`)] }))),
  );
  assert.deepEqual(
    blocks,
    tags.map((tag, i) => ({
      type: "heading",
      level: i + 1,
      children: [{ type: "text", text: `Title ${tag}` }],
    })),
  );
  assert.deepEqual(issues, []);
});

test("keeps bold and italic runs inside a paragraph", () => {
  const { blocks } = convertWithIssues(
    doc(paragraph(text("What this looks like:", 1), text(" your child "), text("cannot", 2), text(" calm", 3))),
  );
  assert.deepEqual(blocks, [
    {
      type: "paragraph",
      children: [
        { type: "text", text: "What this looks like:", bold: true },
        { type: "text", text: " your child " },
        { type: "text", text: "cannot", italic: true },
        { type: "text", text: " calm", bold: true, italic: true },
      ],
    },
  ]);
});

test("maps Lexical's strikethrough, underline and code bits to the right flags", () => {
  const { blocks } = convertWithIssues(doc(paragraph(text("s", 4), text("u", 8), text("c", 16))));
  assert.deepEqual(blocks, [
    {
      type: "paragraph",
      children: [
        { type: "text", text: "s", strikethrough: true },
        { type: "text", text: "u", underline: true },
        { type: "text", text: "c", code: true },
      ],
    },
  ]);
});

test("reports a text format Strapi cannot hold, and keeps the text", () => {
  const { blocks, issues } = convertWithIssues(doc(paragraph(text("x", 1 | 64))));
  assert.deepEqual(blocks, [
    { type: "paragraph", children: [{ type: "text", text: "x", bold: true }] },
  ]);
  assert.equal(issues.length, 1);
});

test("keeps a link's text, address and formatting", () => {
  const { blocks, issues } = convertWithIssues(
    doc(paragraph(text("Call "), link({ url: "tel:988", linkType: "custom" }, text("988 now", 1)), text(" for help"))),
  );
  assert.deepEqual(blocks, [
    {
      type: "paragraph",
      children: [
        { type: "text", text: "Call " },
        { type: "link", url: "tel:988", children: [{ type: "text", text: "988 now", bold: true }] },
        { type: "text", text: " for help" },
      ],
    },
  ]);
  assert.deepEqual(issues, []);
});

test("accepts site-relative and stock Lexical link addresses", () => {
  const { blocks } = convertWithIssues(
    doc(
      paragraph(link({ url: "/docs/adhd" }, text("ADHD"))),
      paragraph({ type: "autolink", url: "https://988lifeline.org", children: [text("988lifeline.org")] }),
    ),
  );
  assert.deepEqual(blocks, [
    { type: "paragraph", children: [{ type: "link", url: "/docs/adhd", children: [{ type: "text", text: "ADHD" }] }] },
    {
      type: "paragraph",
      children: [
        { type: "link", url: "https://988lifeline.org", children: [{ type: "text", text: "988lifeline.org" }] },
      ],
    },
  ]);
});

test("keeps the text of a link whose address Strapi would reject, and reports it", () => {
  for (const fields of [{ url: "#" }, { url: "javascript:alert(1)" }, { url: "not a url" }, { linkType: "internal" }]) {
    const { blocks, issues } = convertWithIssues(doc(paragraph(text("Call "), link(fields, text("988 now")))));
    assert.deepEqual(blocks, [
      { type: "paragraph", children: [{ type: "text", text: "Call 988 now" }] },
    ]);
    assert.equal(issues.length, 1);
    assert.equal(issues[0].type, "link");
  }
});

test("converts a numbered list to an ordered list, keeping inline content", () => {
  const { blocks, issues } = convertWithIssues(
    doc({
      type: "list",
      listType: "number",
      start: 1,
      children: [
        item(text("Call 988", 1), text(" right away")),
        item(link({ url: "https://988lifeline.org" }, text("Chat online"))),
      ],
    }),
  );
  assert.deepEqual(blocks, [
    {
      type: "list",
      format: "ordered",
      children: [
        {
          type: "list-item",
          children: [
            { type: "text", text: "Call 988", bold: true },
            { type: "text", text: " right away" },
          ],
        },
        {
          type: "list-item",
          children: [
            { type: "link", url: "https://988lifeline.org", children: [{ type: "text", text: "Chat online" }] },
          ],
        },
      ],
    },
  ]);
  assert.deepEqual(issues, []);
});

test("reports a numbered list that does not start at 1", () => {
  const { issues } = convertWithIssues(
    doc({ type: "list", listType: "number", start: 2, children: [item(text("Second"))] }),
  );
  assert.deepEqual(issues.map((issue) => issue.type), ["list:start"]);
});

test("keeps nested lists, as children of the parent list, at every depth", () => {
  const { blocks, issues } = convertWithIssues(
    doc({
      type: "list",
      listType: "number",
      children: [
        item(text("Get help from:"), {
          type: "list",
          listType: "bullet",
          children: [
            item(text("A therapist")),
            // Lexical's editor nests by wrapping the sub-list in its own item.
            item({ type: "list", listType: "bullet", children: [item(text("Ask the school"))] }),
          ],
        }),
        item(text("Follow up")),
      ],
    }),
  );
  assert.deepEqual(blocks, [
    {
      type: "list",
      format: "ordered",
      children: [
        { type: "list-item", children: [{ type: "text", text: "Get help from:" }] },
        {
          type: "list",
          format: "unordered",
          indentLevel: 1,
          children: [
            { type: "list-item", children: [{ type: "text", text: "A therapist" }] },
            {
              type: "list",
              format: "unordered",
              indentLevel: 2,
              children: [{ type: "list-item", children: [{ type: "text", text: "Ask the school" }] }],
            },
          ],
        },
        { type: "list-item", children: [{ type: "text", text: "Follow up" }] },
      ],
    },
  ]);
  assert.deepEqual(issues, []);
});

test("converts a quote", () => {
  const { blocks, issues } = convertWithIssues(
    doc({ type: "quote", children: [text("You are not "), text("alone", 2)] }),
  );
  assert.deepEqual(blocks, [
    {
      type: "quote",
      children: [
        { type: "text", text: "You are not " },
        { type: "text", text: "alone", italic: true },
      ],
    },
  ]);
  assert.deepEqual(issues, []);
});

test("turns a line break into a newline in the text", () => {
  const br = { type: "linebreak", version: 1 };
  const { blocks, issues } = convertWithIssues(
    doc(paragraph(text("One"), br, text("Two")), paragraph(link({ url: "/a" }, text("A")), br, text("B"))),
  );
  assert.deepEqual(blocks, [
    { type: "paragraph", children: [{ type: "text", text: "One\nTwo" }] },
    {
      type: "paragraph",
      children: [
        { type: "link", url: "/a", children: [{ type: "text", text: "A" }] },
        { type: "text", text: "\nB" },
      ],
    },
  ]);
  assert.deepEqual(issues, []);
});

test("reports unknown nodes, keeping any text they hold", () => {
  const { blocks, issues } = convertWithIssues(
    doc(
      { type: "callout", children: [paragraph(text("Safety note"))] },
      { type: "upload", value: 7 },
      { type: "horizontalrule" },
    ),
  );
  assert.deepEqual(blocks, [
    { type: "paragraph", children: [{ type: "text", text: "Safety note" }] },
  ]);
  assert.deepEqual(issues.map((issue) => issue.type), ["paragraph", "callout", "upload", "horizontalrule"]);
});

test("reports a heading whose level is missing", () => {
  const { issues } = convertWithIssues(doc({ type: "heading", children: [text("Odd one")] }));
  assert.deepEqual(issues.map((issue) => issue.type), ["heading"]);
});

test("summarizeIssues groups repeats with a count", () => {
  assert.deepEqual(
    summarizeIssues([
      { type: "horizontalrule", detail: "dropped" },
      { type: "upload", detail: "dropped" },
      { type: "horizontalrule", detail: "dropped" },
    ]),
    ["horizontalrule: dropped (x2)", "upload: dropped"],
  );
});
