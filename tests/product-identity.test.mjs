// Product identity guard.
//
// The name and the base URL live in src/config/product.mjs and nowhere else, so
// a rename is one edit and a new domain is one line. This test proves that, and
// stops the old name from creeping back into copy.

import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { PRODUCT, productBaseUrl, productHost, productTitle, productUrl } from "../src/config/product.mjs";

const BASE_ENV = [
  "NEXT_PUBLIC_SITE_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_URL",
  "NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL",
  "NEXT_PUBLIC_VERCEL_URL",
];

function withEnv(values, run) {
  const saved = {};
  for (const name of BASE_ENV) {
    saved[name] = process.env[name];
    delete process.env[name];
  }
  Object.assign(process.env, values);
  try {
    return run();
  } finally {
    for (const name of BASE_ENV) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  }
}

test("the product name is the one the owner chose", () => {
  assert.equal(PRODUCT.name, "Togarya");
  assert.equal(PRODUCT.nameAr, "تجاري");
});

test("there is no domain, and nothing invents one", () => {
  assert.equal(PRODUCT.domain, "");
  withEnv({}, () => {
    assert.equal(productBaseUrl(), "");
    assert.equal(productHost(), "");
  });
});

test("links stay relative when no base is configured", () => {
  withEnv({}, () => {
    assert.equal(productUrl("/"), "/");
    assert.equal(productUrl("/pos"), "/pos");
    assert.equal(productUrl("merchant"), "/merchant");
  });
});

test("a configured base makes links absolute, and the domain setting wins over the deployment", () => {
  withEnv({ NEXT_PUBLIC_SITE_URL: "https://example.test/" }, () => {
    assert.equal(productBaseUrl(), "https://example.test");
    assert.equal(productUrl("/login"), "https://example.test/login");
    assert.equal(productHost(), "example.test");
  });
  withEnv({ VERCEL_PROJECT_PRODUCTION_URL: "deploy-abc.vercel.app" }, () => {
    assert.equal(productBaseUrl(), "https://deploy-abc.vercel.app");
    assert.equal(productUrl("/"), "https://deploy-abc.vercel.app/");
  });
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
  }
  assert.deepEqual(offenders, []);
});

test("no source file hardcodes a hostname", () => {
  const offenders = [];
  for (const file of walk(new URL("../src/", import.meta.url))) {
    if (!/\.(tsx|ts|mjs|css)$/.test(file)) continue;
    const text = readFileSync(file, "utf8");
    for (const host of ["khedmty-swart.vercel.app", "togarya.com", ".vercel.app"]) {
      if (text.includes(host)) offenders.push(`${file} contains ${host}`);
    }
  }
  assert.deepEqual(offenders, [], "build URLs with productUrl() and read the host from the environment");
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
