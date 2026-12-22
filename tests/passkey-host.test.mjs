import test from "node:test";
import assert from "node:assert/strict";
import { passkeyHost, passkeyOrigin, passkeyRpId, requestHost } from "../src/lib/passkey-host.mjs";

test("a host is the host, whatever case and port it arrives with", () => {
  assert.equal(passkeyHost("Togarya.Vercel.App:443"), "togarya.vercel.app");
  assert.equal(passkeyRpId("togarya.vercel.app"), "togarya.vercel.app");
  assert.equal(passkeyOrigin("togarya.vercel.app"), "https://togarya.vercel.app");
});

test("the old host keeps its own relying party after a rename", () => {
  assert.equal(passkeyRpId("khedmty-swart.vercel.app"), "khedmty-swart.vercel.app");
  assert.notEqual(passkeyRpId("khedmty-swart.vercel.app"), passkeyRpId("togarya.vercel.app"));
});

test("a spoofed or malformed host is refused rather than trusted", () => {
  for (const bad of ["", null, "nodot", ".", "a..b.com", "evil.com/x", "evil com", "-bad.com."]) {
    assert.equal(passkeyHost(bad), "", `expected ${String(bad)} to be refused`);
  }
});

test("a local machine is allowed and stays on http", () => {
  assert.equal(passkeyRpId("localhost:3000"), "localhost");
  assert.equal(passkeyOrigin("localhost:3000"), "http://localhost");
});

test("the proxy header wins over the raw host", () => {
  const headers = new Headers({ host: "internal:3000", "x-forwarded-host": "togarya.vercel.app" });
  assert.equal(requestHost(headers), "togarya.vercel.app");
  assert.equal(requestHost(new Headers({ host: "togarya.vercel.app" })), "togarya.vercel.app");
});
