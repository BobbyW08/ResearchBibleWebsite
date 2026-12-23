import { test } from "node:test";
import assert from "node:assert";
import { lexicalToStrapiBlocks } from "./lexical-to-strapi-blocks.ts";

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
