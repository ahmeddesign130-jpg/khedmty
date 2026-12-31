#!/usr/bin/env node
/**
 * Fail the build on a dictionary key that appears twice.
 *
 * The Arabic copy is one object literal keyed by the English. Two entries with
 * the same key are accepted by TypeScript and by the bundler, and the build
 * still fails — silently, only at deploy time, three times so far. This reads
 * the file as text and stops the build before the deploy does.
 */
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/lib/ar-copy.ts", import.meta.url), "utf8");
const seen = new Map();
const duplicates = [];

for (const line of source.split("\n")) {
  const match = line.match(/^\s*"((?:[^"\\]|\\.)*)"\s*:\s*"(?:[^"\\]|\\.)*"\s*,?\s*$/);
  if (!match) continue;
  const key = match[1];
  if (seen.has(key)) duplicates.push(key);
  else seen.set(key, true);
}

if (duplicates.length > 0) {
  console.error(`ar-copy.ts has ${duplicates.length} duplicated key(s):`);
  for (const key of duplicates) console.error(`  - ${key}`);
  process.exit(1);
}

console.log(`ar-copy.ts: ${seen.size} keys, none duplicated.`);
