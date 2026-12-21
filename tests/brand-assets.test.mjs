// The logo set must exist on disk, in the sizes the config claims, drawn from
// one geometry. This keeps the config and public/brand from drifting apart.

import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { PRODUCT } from "../src/config/product.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

test("every logo path in the config points at a real file", () => {
  for (const [name, path] of Object.entries(PRODUCT.logo)) {
    assert.ok(path.startsWith("/brand/"), `${name} should live under /brand/`);
    const file = `${root}public${path}`;
    assert.ok(existsSync(file), `${name} is missing at ${file}`);
    assert.ok(statSync(file).size > 100, `${name} looks empty`);
  }
});

// The palette moved from green and white to navy and orange, and the mark is now
// the shopfront (direction A). This test used to assert the green mark; it now
// guards the mark that actually ships.
test("the mark is the shopfront in brand navy and orange", () => {
  const svg = readFileSync(`${root}public/brand/mark.svg`, "utf8");
  assert.match(svg, /#131921/, "the tile must be the brand navy");
  assert.match(svg, /#F59E0B/, "the shopfront must be the brand orange");
  assert.doesNotMatch(svg, /gradient|filter|shadow/i, "no gradients, filters or shadows");
  assert.doesNotMatch(svg, /#0F5132/i, "the old green must be gone");
  // One tile, one shopfront path with the doorway cut out of it: no detail that
  // would disappear at 16px.
  assert.equal((svg.match(/<path/g) || []).length, 1);
  assert.match(svg, /fill-rule="evenodd"/, "the doorway must be cut out of the shopfront");
  assert.equal((svg.match(/<rect/g) || []).length, 1, "one tile behind the shopfront");
});

test("the mono cuts are the same shape in one colour", () => {
  const navy = readFileSync(`${root}public/brand/mark-mono-navy.svg`, "utf8");
  const white = readFileSync(`${root}public/brand/mark-mono-white.svg`, "utf8");
  assert.match(navy, /#131921/);
  assert.match(white, /#FFFFFF/);
  assert.doesNotMatch(white, /<rect/, "the mono cut carries no tile");
});

test("the icon set covers the sizes a browser and a phone ask for", () => {
  for (const size of [16, 32, 48, 180, 192, 512]) {
    const file = `${root}public/brand/icon-${size}.png`;
    assert.ok(existsSync(file), `icon-${size}.png is missing`);
    const header = readFileSync(file).subarray(0, 24);
    // PNG signature, then IHDR width at byte 16.
    assert.equal(header.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(header.readUInt32BE(16), size, `icon-${size}.png is not ${size}px wide`);
  }
});
