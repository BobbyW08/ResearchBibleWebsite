import { test } from "node:test";
import assert from "node:assert/strict";
import { injectMarkers } from "./adhd-blocks-injector.ts";
import type { StrapiBlocksNode } from "./migration/lexical-to-strapi-blocks.ts";

const paragraph = (text: string): StrapiBlocksNode => ({
  type: "paragraph",
  children: [{ type: "text", text }],
});

const components = {
  DualPathwayDiagram: "DualPathwayDiagram-component",
  StrategyExplorer: "StrategyExplorer-component",
};

test("injects a component for a marker in the middle of the body", () => {
  const blocks: StrapiBlocksNode[] = [
    paragraph("Intro paragraph."),
    paragraph("[COMPONENT: DualPathwayDiagram]"),
    paragraph("Closing paragraph."),
  ];

  const { data, injections } = injectMarkers(blocks, components);

  assert.equal(injections.length, 1);
  assert.equal(injections[0].Component, "DualPathwayDiagram-component");

  assert.deepEqual(data[0], blocks[0]);
  assert.deepEqual(data[1], {
    type: "adhd-component-marker",
    markerKey: injections[0].key,
    injectionIndex: 0,
    children: [],
  });
  assert.deepEqual(data[2], blocks[2]);
});

test("injects a component when the marker is the very first block", () => {
  const blocks: StrapiBlocksNode[] = [
    paragraph("[COMPONENT: DualPathwayDiagram]"),
    paragraph("Rest of the body."),
  ];

  const { data, injections } = injectMarkers(blocks, components);

  assert.equal(injections.length, 1);
  assert.equal(data[0].type, "adhd-component-marker");
  assert.deepEqual(data[1], blocks[1]);
});

test("injects a component when the marker is the very last block", () => {
  const blocks: StrapiBlocksNode[] = [
    paragraph("Rest of the body."),
    paragraph("[COMPONENT: StrategyExplorer]"),
  ];

  const { data, injections } = injectMarkers(blocks, components);

  assert.equal(injections.length, 1);
  assert.equal(injections[0].Component, "StrategyExplorer-component");
  assert.deepEqual(data[0], blocks[0]);
  assert.equal(data[1].type, "adhd-component-marker");
});

test("returns the body unchanged with no injections when there are no markers", () => {
  const blocks: StrapiBlocksNode[] = [
    paragraph("Just a normal paragraph."),
    { type: "list", format: "unordered", children: [
      { type: "list-item", children: [{ type: "text", text: "Item one" }] },
    ] },
  ];

  const { data, injections } = injectMarkers(blocks, components);

  assert.deepEqual(data, blocks);
  assert.deepEqual(injections, []);
});

test("leaves a marker-shaped paragraph alone when the component name is unknown", () => {
  const blocks: StrapiBlocksNode[] = [paragraph("[COMPONENT: NotARealComponent]")];

  const { data, injections } = injectMarkers(blocks, components);

  assert.deepEqual(data, blocks);
  assert.deepEqual(injections, []);
});

test("handles a null/undefined body the same way the old Lexical version did", () => {
  assert.deepEqual(injectMarkers(null, components), { data: [], injections: [] });
  assert.deepEqual(injectMarkers(undefined, components), { data: [], injections: [] });
});
