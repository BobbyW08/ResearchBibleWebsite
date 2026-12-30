import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { getAnthropicClient, SITUATION_ROUTER_MODEL } from "./client.ts";

const originalKey = process.env.ANTHROPIC_API_KEY;

beforeEach(() => {
  delete process.env.ANTHROPIC_API_KEY;
});
afterEach(() => {
  if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY;
  else process.env.ANTHROPIC_API_KEY = originalKey;
});

test("getAnthropicClient returns null when ANTHROPIC_API_KEY is unset", () => {
  assert.equal(getAnthropicClient(), null);
});

test("getAnthropicClient returns a configured client when ANTHROPIC_API_KEY is set", () => {
  process.env.ANTHROPIC_API_KEY = "test-key";
  const client = getAnthropicClient();
  assert.notEqual(client, null);
});

test("SITUATION_ROUTER_MODEL is not one of Anthropic's Covered Models", () => {
  const coveredModelPrefixes = ["claude-fable", "claude-mythos", "claude-opus-5-6"];
  assert.ok(
    !coveredModelPrefixes.some((prefix) => SITUATION_ROUTER_MODEL.startsWith(prefix)),
    `${SITUATION_ROUTER_MODEL} must not be a Covered Model — zero retention relies on this`,
  );
});
