/**
 * Unit tests for lib/research-bibles/sync-action.ts
 *
 * Run with:
 *   node --experimental-strip-types --test lib/research-bibles/sync-action.test.ts
 *
 * Covers every row of the v24 Task 3 decision table plus fingerprint stability.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { decideSyncAction, bodyFingerprint, type SyncActionInput } from "./sync-action.ts";

const HASH_A = "aaaa0000aaaa0000";
const HASH_B = "bbbb1111bbbb1111";
const FP_A = "ffff0000ffff0000";
const FP_B = "ffff1111ffff1111";

function base(): SyncActionInput {
  return {
    lastSyncedSourceHash: HASH_A,
    lastSyncedBodyFingerprint: FP_A,
    storedBodyFingerprint: FP_A,
    acceptDriveVersion: false,
    newSourceHash: HASH_A,
    newBodyFingerprint: FP_A,
  };
}

// --- Decision table rows ---

test("acceptDriveVersion ticked -> overwrite regardless of any other field", () => {
  const result = decideSyncAction({ ...base(), acceptDriveVersion: true });
  assert.deepEqual(result, { decision: "overwrite" });
});

test("acceptDriveVersion ticked even with no baseline -> overwrite", () => {
  const result = decideSyncAction({
    ...base(),
    lastSyncedSourceHash: null,
    lastSyncedBodyFingerprint: null,
    acceptDriveVersion: true,
  });
  assert.deepEqual(result, { decision: "overwrite" });
});

test("legacy: no baseline, Drive body fp matches stored body fp -> establish_baseline", () => {
  const result = decideSyncAction({
    ...base(),
    lastSyncedSourceHash: null,
    lastSyncedBodyFingerprint: null,
    newBodyFingerprint: FP_A,
    storedBodyFingerprint: FP_A,
  });
  assert.deepEqual(result, { decision: "establish_baseline" });
});

test("legacy: no baseline, Drive body fp differs from stored fp -> conflict", () => {
  const result = decideSyncAction({
    ...base(),
    lastSyncedSourceHash: null,
    lastSyncedBodyFingerprint: null,
    newBodyFingerprint: FP_B,
    storedBodyFingerprint: FP_A,
    newSourceHash: HASH_B,
  });
  assert.equal(result.decision, "conflict");
  if (result.decision === "conflict") {
    assert.equal(result.sourceHash, HASH_B);
  }
});

test("legacy: no baseline, stored body fp null (no body yet) -> conflict", () => {
  const result = decideSyncAction({
    ...base(),
    lastSyncedSourceHash: null,
    lastSyncedBodyFingerprint: null,
    storedBodyFingerprint: null,
    newBodyFingerprint: FP_A,
    newSourceHash: HASH_A,
  });
  assert.equal(result.decision, "conflict");
});

test("baseline present, newHash == lastSyncedSourceHash -> skip", () => {
  const result = decideSyncAction({ ...base() });
  assert.deepEqual(result, { decision: "skip" });
});

test("baseline present, admin edited body (stored fp != baseline fp) -> conflict", () => {
  const result = decideSyncAction({
    ...base(),
    storedBodyFingerprint: FP_B,
    newSourceHash: HASH_B,
    newBodyFingerprint: FP_B,
  });
  assert.equal(result.decision, "conflict");
  if (result.decision === "conflict") {
    assert.equal(result.sourceHash, HASH_B);
  }
});

test("baseline present, hashes differ, body fingerprints match -> update", () => {
  const result = decideSyncAction({
    ...base(),
    newSourceHash: HASH_B,
    newBodyFingerprint: FP_B,
    storedBodyFingerprint: FP_A,
    lastSyncedBodyFingerprint: FP_A,
  });
  assert.deepEqual(result, { decision: "update" });
});

// --- bodyFingerprint stability ---

test("bodyFingerprint: same in-memory object produces same value", () => {
  const body = { root: { type: "root", children: [{ type: "paragraph", children: [] }] } };
  assert.equal(bodyFingerprint(body), bodyFingerprint(body));
});

test("bodyFingerprint: different key ordering produces same value (JSONB stability)", () => {
  const a = { z: 1, a: 2 };
  const b = { a: 2, z: 1 };
  assert.equal(bodyFingerprint(a), bodyFingerprint(b));
});

test("bodyFingerprint: nested key ordering produces same value", () => {
  const a = { root: { z: 1, a: 2 } };
  const b = { root: { a: 2, z: 1 } };
  assert.equal(bodyFingerprint(a), bodyFingerprint(b));
});

test("bodyFingerprint: changed content produces different value", () => {
  const a = { root: { type: "root", children: [{ text: "hello" }] } };
  const b = { root: { type: "root", children: [{ text: "world" }] } };
  assert.notEqual(bodyFingerprint(a), bodyFingerprint(b));
});

// Scenario 8b: legacy doc, admin edited body, Drive content UNCHANGED -> conflict
// Distinguishes from scenario 7 where Drive content also changed.
// The admin edit must be preserved; a conflict is the only safe outcome.
test("8b: legacy no baseline, admin edited body, Drive content unchanged -> conflict", () => {
  const result = decideSyncAction({
    lastSyncedSourceHash: null,
    lastSyncedBodyFingerprint: null,
    storedBodyFingerprint: FP_B,   // admin changed the body
    acceptDriveVersion: false,
    newSourceHash: HASH_A,         // Drive file did NOT change
    newBodyFingerprint: FP_A,      // Drive body differs from what admin wrote
  });
  assert.equal(result.decision, "conflict");
  if (result.decision === "conflict") {
    assert.equal(result.sourceHash, HASH_A);
  }
});
