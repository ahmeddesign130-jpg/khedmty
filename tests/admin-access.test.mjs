import assert from "node:assert/strict";
import test from "node:test";

import { isOwnerRecord } from "../src/lib/owner-guard.mjs";
import { ADMIN_PERMISSIONS, canAccessAdmin, normalisePermissions, resolveOwnerEmails } from "../src/lib/admin-access.mjs";

const OWNER_EMAILS = ["ahmeddesign130@gmail.com"];
const owner = { role: "SUPER_ADMIN", email: "ahmeddesign130@gmail.com", permissions: [] };
const adminWithOrders = { role: "SUPER_ADMIN", email: "admin@example.com", permissions: ["ORDERS"] };
const customer = { role: "CUSTOMER", email: "customer@example.com", permissions: [] };

test("the owner opens every section", () => {
  for (const permission of ADMIN_PERMISSIONS) {
    assert.equal(canAccessAdmin(owner, permission, OWNER_EMAILS, isOwnerRecord), true, permission);
  }
  assert.equal(canAccessAdmin(owner, undefined, OWNER_EMAILS, isOwnerRecord), true);
});

test("an admin opens only what he was granted", () => {
  assert.equal(canAccessAdmin(adminWithOrders, "ORDERS", OWNER_EMAILS, isOwnerRecord), true);
  assert.equal(canAccessAdmin(adminWithOrders, "PAYMENTS", OWNER_EMAILS, isOwnerRecord), false);
  assert.equal(canAccessAdmin(adminWithOrders, "USERS", OWNER_EMAILS, isOwnerRecord), false);
});

test("an admin always reaches the dashboard", () => {
  assert.equal(canAccessAdmin(adminWithOrders, undefined, OWNER_EMAILS, isOwnerRecord), true);
});

test("an ordinary account reaches nothing in the admin area", () => {
  assert.equal(canAccessAdmin(customer, undefined, OWNER_EMAILS, isOwnerRecord), false);
  assert.equal(canAccessAdmin(customer, "ORDERS", OWNER_EMAILS, isOwnerRecord), false);
  assert.equal(canAccessAdmin(null, "ORDERS", OWNER_EMAILS, isOwnerRecord), false);
});

test("a granted permission on a non-admin role grants nothing", () => {
  assert.equal(canAccessAdmin({ role: "STORE_MANAGER", email: "m@example.com", permissions: ["ORDERS"] }, "ORDERS", OWNER_EMAILS, isOwnerRecord), false);
});

test("only known permissions survive a save", () => {
  assert.deepEqual(normalisePermissions(["orders", "PAYMENTS", "root", ""]), ["ORDERS", "PAYMENTS"]);
  assert.deepEqual(normalisePermissions([]), []);
  assert.deepEqual(normalisePermissions(undefined), []);
});

test("the owner list is never empty and never carries blanks", () => {
  const resolved = resolveOwnerEmails("");
  assert.ok(resolved.length > 0);
  assert.equal(resolved.includes(""), false);
  for (const value of resolved) assert.equal(value, value.trim().toLowerCase());
});

test("a stored owner address is resolved first", () => {
  const resolved = resolveOwnerEmails("Owner@Example.com");
  assert.equal(resolved[0], "owner@example.com");
});
