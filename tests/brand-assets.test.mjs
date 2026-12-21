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

test("the mark is two shapes in the brand green and white", () => {
  const svg = readFileSync(`${root}public/brand/mark.svg`, "utf8");
  assert.match(svg, /#0F5132/, "the square must be the brand primary");
  assert.match(svg, /#FFFFFF/, "the mark must be white");
  assert.doesNotMatch(svg, /gradient|filter|shadow/i, "no gradients, filters or shadows");
  // The shopfront is one path with the doorway cut out, and the canopy is a bar
  // plus three bays, plus the two dots.
  assert.equal((svg.match(/<path/g) || []).length, 1);
  assert.match(svg, /fill-rule="evenodd"/, "the doorway must be cut out of the shopfront");
  assert.equal((svg.match(/<rect/g) || []).length, 7, "square, canopy bar, three bays, two dots");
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
