import crypto from "node:crypto";

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[k] = sortKeys((value as Record<string, unknown>)[k]);
    }
    return sorted;
  }
  return value;
}

export function bodyFingerprint(body: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(sortKeys(body)), "utf-8")
    .digest("hex");
}

export interface SyncActionInput {
  lastSyncedSourceHash: string | null;
  lastSyncedBodyFingerprint: string | null;
  storedBodyFingerprint: string | null;
  acceptDriveVersion: boolean;
  newSourceHash: string;
  newBodyFingerprint: string;
}

export type SyncDecision =
  | { decision: "skip" }
  | { decision: "establish_baseline" }
  | { decision: "update" }
  | { decision: "overwrite" }
  | { decision: "conflict"; sourceHash: string };

/**
 * Pure decision function for the Drive sync. No I/O, no side effects.
 * The route calls this once it has computed newSourceHash, newBodyFingerprint,
 * and read the latest draft's syncState and stored body fingerprint.
 *
 * Decision table (v24):
 *   acceptDriveVersion ticked                        -> overwrite
 *   Legacy (no baseline) + new body fp == stored fp  -> establish_baseline (caller returns "unchanged")
 *   Legacy (no baseline) + fingerprints differ       -> conflict
 *   Baseline present + newHash == lastSyncedSourceHash -> skip
 *   Baseline present + stored fp != lastSyncedBodyFp -> conflict (admin edited)
 *   Baseline present + hashes differ + fps match     -> update
 */
export function decideSyncAction(input: SyncActionInput): SyncDecision {
  const {
    lastSyncedSourceHash,
    lastSyncedBodyFingerprint,
    storedBodyFingerprint,
    acceptDriveVersion,
    newSourceHash,
    newBodyFingerprint,
  } = input;

  if (acceptDriveVersion) {
    return { decision: "overwrite" };
  }

  const hasBaseline =
    lastSyncedSourceHash !== null && lastSyncedBodyFingerprint !== null;

  if (!hasBaseline) {
    if (storedBodyFingerprint !== null && newBodyFingerprint === storedBodyFingerprint) {
      return { decision: "establish_baseline" };
    }
    return { decision: "conflict", sourceHash: newSourceHash };
  }

  if (newSourceHash === lastSyncedSourceHash) {
    return { decision: "skip" };
  }

  if (storedBodyFingerprint !== null && storedBodyFingerprint !== lastSyncedBodyFingerprint) {
    return { decision: "conflict", sourceHash: newSourceHash };
  }

  return { decision: "update" };
}
