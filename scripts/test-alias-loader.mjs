// Resolves this project's "@/" tsconfig path alias for plain `node --test`
// runs, which have no bundler to do it for them. Next.js (and tsc, via
// tsconfig's "paths") already resolve "@/" on their own; this loader exists
// only so a test file can import an existing lib file that itself uses "@/"
// imports (e.g. lib/pain-points-reader.ts -> "@/lib/pain-point-icons").
//
// Usage: node --import ./scripts/register-test-alias-loader.mjs --test ...

import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = new URL("../", import.meta.url);
const CANDIDATE_EXTENSIONS = ["", ".ts", ".tsx", "/index.ts"];

export async function resolve(specifier, context, nextResolve) {
  if (!specifier.startsWith("@/")) {
    return nextResolve(specifier, context);
  }

  const relativePath = specifier.slice(2);
  for (const ext of CANDIDATE_EXTENSIONS) {
    const candidateUrl = new URL(relativePath + ext, repoRoot);
    if (existsSync(fileURLToPath(candidateUrl))) {
      return nextResolve(pathToFileURL(fileURLToPath(candidateUrl)).href, context);
    }
  }

  return nextResolve(specifier, context);
}
