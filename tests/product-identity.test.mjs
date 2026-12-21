// Product identity guard.
//
// The name and the domain live in src/config/product.mjs and nowhere else, so a
// rename is one edit. This test proves that, and stops the old name from
// creeping back into copy.

import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { PRODUCT, productBaseUrl, productTitle, productUrl } from "../src/config/product.mjs";

test("the product name and domain are the ones the owner chose", () => {
  assert.equal(PRODUCT.name, "Togarya");
  assert.equal(PRODUCT.nameAr, "تجاري");
  assert.equal(PRODUCT.domain, "togarya.com");
});

test("links are built from the config, with a scheme and no trailing slash", () => {
  assert.equal(productBaseUrl(), "https://togarya.com");
  assert.equal(productUrl("/"), "https://togarya.com/");
  assert.equal(productUrl("/pos"), "https://togarya.com/pos");
  assert.equal(productUrl("merchant"), "https://togarya.com/merchant");
});

test("a preview host can override the base without touching the name", () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = "https://preview.example.com/";
  try {
    assert.equal(productBaseUrl(), "https://preview.example.com");
    assert.equal(productUrl("/login"), "https://preview.example.com/login");
    assert.equal(PRODUCT.name, "Togarya");
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test("page titles read in Arabic", () => {
  assert.equal(productTitle(), "تجاري | منصة المتاجر");
  assert.equal(productTitle("نظام نقاط البيع"), "تجاري | نظام نقاط البيع");
});

test("the old name is gone from the source", () => {
  const offenders = [];
  for (const file of walk(new URL("../src/", import.meta.url))) {
    if (!/\.(tsx|ts|mjs|css)$/.test(file)) continue;
    const text = readFileSync(file, "utf8");
    if (text.includes("خِدمتي")) offenders.push(`${file} still says خِدمتي`);
    // The current deployment host is allowed in exactly one place: the config,
    // where it is documented as the host the app is served from today.
    if (text.includes("khedmty-swart.vercel.app") && !file.endsWith("/src/config/product.mjs")) {
      offenders.push(`${file} still links the old hostname`);
    }
  }
  assert.deepEqual(offenders, []);
});

test("the current deployment host is written in one place only", () => {
  const config = readFileSync(new URL("../src/config/product.mjs", import.meta.url), "utf8");
  assert.equal(config.split("khedmty-swart.vercel.app").length - 1, 1);
});

test("the domain is written in one place only", () => {
  const offenders = [];
  for (const file of walk(new URL("../src/", import.meta.url))) {
    if (!/\.(tsx|ts|mjs|css)$/.test(file)) continue;
    if (file.endsWith("/src/config/product.mjs")) continue;
    if (readFileSync(file, "utf8").includes("togarya.com")) offenders.push(file);
  }
  assert.deepEqual(offenders, [], "build links with productUrl() instead of writing the hostname");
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
