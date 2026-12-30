import { test } from "node:test";
import assert from "node:assert/strict";
import { QUESTION_BANK, QUESTION_BANK_IDS } from "./question-bank.ts";

// Simple ban-list, not exhaustive NLP: catches a model-authored question that
// slips into stating a diagnosis or certainty instead of asking the parent
// something reflective.
const CLINICAL_CERTAINTY_PATTERNS = [
  /\bI diagnose\b/i,
  /\bI('m| am) (certain|sure|positive) (you|your (child|kid))\b/i,
  /\bthis (means|proves) (you|your (child|kid)) (has|have)\b/i,
  /\byou (definitely|certainly) have\b/i,
  /\byour (child|kid) (definitely|certainly) has\b/i,
];

test("every question bank entry has non-empty text and at least one tag", () => {
  assert.ok(QUESTION_BANK.length > 0);
  for (const entry of QUESTION_BANK) {
    assert.ok(entry.text.trim().length > 0, `${entry.id} has empty text`);
    assert.ok(entry.tags.length > 0, `${entry.id} has no tags`);
  }
});

test("every question bank id is unique", () => {
  const ids = QUESTION_BANK.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("QUESTION_BANK_IDS matches the entries' ids", () => {
  for (const entry of QUESTION_BANK) {
    assert.ok(QUESTION_BANK_IDS.has(entry.id));
  }
  assert.equal(QUESTION_BANK_IDS.size, QUESTION_BANK.length);
});

test("no question contains first-person-singular clinical certainty language", () => {
  for (const entry of QUESTION_BANK) {
    for (const pattern of CLINICAL_CERTAINTY_PATTERNS) {
      assert.ok(!pattern.test(entry.text), `${entry.id} matched ${pattern}: "${entry.text}"`);
    }
  }
});

test("each pillar has at least 3 relevant candidate questions", () => {
  const pillars = ["stabilize", "connect", "structure", "adapt"];
  for (const pillar of pillars) {
    const count = QUESTION_BANK.filter((entry) => entry.tags.includes(pillar)).length;
    assert.ok(count >= 3, `pillar "${pillar}" has only ${count} candidate questions`);
  }
});
