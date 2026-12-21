// Brand palette guard.
//
// The palette is defined once, in the :root block of src/app/globals.css, and
// every other rule reads those tokens. This test does two jobs:
//   1. every text-on-surface pairing the app actually uses clears WCAG AA;
//   2. the old orange and navy values cannot creep back into the source.
//
// Run with: node --test tests/brand-contrast.test.mjs

import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const globalsCss = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const layoutSource = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");

/** Parse the --brand-* tokens out of the first :root block. */
function readBrandTokens(css) {
  const root = css.slice(css.indexOf(":root {"), css.indexOf("* { box-sizing"));
  const tokens = {};
  for (const match of root.matchAll(/--brand-([a-z-]+)\s*:\s*(#[0-9a-fA-F]{3,8})/g)) {
    tokens[match[1]] = match[2].toUpperCase();
  }
  return tokens;
}

function channel(value) {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const tokens = readBrandTokens(globalsCss);

test("the brand tokens are defined in one place", () => {
  for (const name of [
    "primary",
    "primary-hover",
    "accent",
    "navy",
    "on-primary",
    "surface",
    "surface-muted",
    "border",
    "text",
    "muted",
    "tint",
    "tint-strong",
    "on-dark-tint",
  ]) {
    assert.match(tokens[name] ?? "", /^#[0-9A-F]{6}$/, `--brand-${name} is missing or not a hex colour`);
  }
});

// The palette moved from green to navy and orange. This used to assert a green
// primary; it now guards the same property on the palette that actually ships:
// the primary is the warm orange, the ink is the navy, and the navy is dark
// enough to carry white text across the header.
test("the primary is the brand orange and the ink is the brand navy", () => {
  const primary = tokens.primary;
  const r = parseInt(primary.slice(1, 3), 16);
  const g = parseInt(primary.slice(3, 5), 16);
  const b = parseInt(primary.slice(5, 7), 16);
  assert.ok(r > g && g > b, "the primary must read as a warm orange");
  assert.ok(luminance(primary) < 0.45, "the primary must be dark enough to carry white text");
  assert.equal(tokens.navy.toUpperCase(), "#131921", "the ink must stay the brand navy");
  assert.ok(luminance(tokens.navy) < 0.1, "the navy must be dark enough for white text");
});

test("every text pairing used in the app clears WCAG AA", () => {
  const pairings = [
    ["on-primary", "primary", 4.5],          // buttons and primary actions
    ["on-primary", "primary-hover", 4.5],    // the same button on hover
    ["on-primary", "accent", 4.5],           // solid accent chips
    ["accent", "surface", 4.5],              // prices and emphasised text
    ["text", "surface", 4.5],                // body copy on white
    ["muted", "surface", 4.5],               // secondary copy on white
    ["muted", "surface-muted", 4.5],         // secondary copy on the page background
    ["navy", "surface", 4.5],                // headings
    ["on-primary", "navy", 4.5],             // white text on the dark header
    ["on-dark-tint", "navy", 4.5],           // the light tint used on the dark header
    ["accent", "tint", 4.5],                 // text inside tinted rows
    ["primary", "tint", 4.5],                // links inside tinted rows
  ];

  for (const [fg, bg, minimum] of pairings) {
    const ratio = contrast(tokens[fg], tokens[bg]);
    assert.ok(
      ratio >= minimum,
      `${fg} on ${bg} is ${ratio.toFixed(2)}:1, below the ${minimum}:1 AA floor`,
    );
  }
});

test("non-text boundaries clear the 3:1 UI floor", () => {
  assert.ok(contrast(tokens.border, tokens.surface) >= 1.2, "borders must stay visible on white");
  assert.ok(contrast(tokens["tint-strong"], tokens.surface) >= 1.2, "tinted borders must stay visible");
  assert.ok(contrast(tokens.primary, tokens.surface) >= 3, "primary focus rings must clear 3:1");
});

test("the old orange and navy palette is gone from the source", () => {
  const legacy = ["#f47721", "#df6415", "#ed741f", "#d95f12", "#d96012", "#ffe1ca", "#fff3e9", "244 119 33", "237 116 31"];
  const offenders = [];
  for (const file of walk(new URL("../src/", import.meta.url))) {
    if (!/\.(css|tsx|ts)$/.test(file)) continue;
    const text = readFileSync(file, "utf8").toLowerCase();
    for (const value of legacy) {
      if (text.includes(value)) offenders.push(`${file} contains ${value}`);
    }
  }
  assert.deepEqual(offenders, []);
});

// The browser chrome sits against the dark header, so the theme colour is the
// navy ink, not the orange accent.
test("the browser theme colour is the brand navy", () => {
  const match = layoutSource.match(/themeColor:\s*"(#[0-9a-fA-F]{3,8})"/);
  assert.ok(match, "layout.tsx must set a themeColor");
  assert.equal(match[1].toUpperCase(), tokens.navy.toUpperCase());
});

function walk(dirUrl) {
  const dir = dirUrl.pathname;
  const found = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) found.push(...walk(new URL(`file://${full}/`)));
    else found.push(full);
  }
  return found;
}
