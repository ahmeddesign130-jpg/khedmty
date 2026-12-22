import assert from "node:assert/strict";
import test from "node:test";

import { isOwnerRecord, touchesOwner, assertNotOwner, OwnerProtectedError } from "../src/lib/owner-guard.mjs";

const OWNER_EMAILS = ["ahmeddesign130@gmail.com"];

test("the owner is an address, not a role", () => {
  // The failure this guards against: if the role were enough, the first admin
  // added could never be demoted again.
  assert.equal(isOwnerRecord({ role: "SUPER_ADMIN", email: "someone@else.test" }, OWNER_EMAILS), false);
});

test("the owner is recognised by address, whatever its role is", () => {
  assert.equal(isOwnerRecord({ role: "SUPER_ADMIN", email: "ahmeddesign130@gmail.com" }, OWNER_EMAILS), true);
  assert.equal(isOwnerRecord({ role: "CUSTOMER", email: "AhmedDesign130@Gmail.com " }, OWNER_EMAILS), true);
});

test("an ordinary account is not the owner", () => {
  assert.equal(isOwnerRecord({ role: "CUSTOMER", email: "someone@example.com" }, OWNER_EMAILS), false);
  assert.equal(isOwnerRecord({ role: "STORE_MANAGER", email: "manager@example.com" }, OWNER_EMAILS), false);
});

test("no record, no owner", () => {
  assert.equal(isOwnerRecord(null, OWNER_EMAILS), false);
  assert.equal(isOwnerRecord(undefined, OWNER_EMAILS), false);
});

test("every owner-sensitive change is refused on the owner record", () => {
  const owner = { role: "SUPER_ADMIN", email: "ahmeddesign130@gmail.com" };
  for (const changes of [
    { role: "CUSTOMER" },
    { role: "STORE_MANAGER" },
    { status: "SUSPENDED" },
    { email: "someone@else.test" },
    { passwordHash: "x" },
    { delete: true },
  ]) {
    assert.equal(touchesOwner(owner, changes, OWNER_EMAILS), true, JSON.stringify(changes));
    assert.throws(() => assertNotOwner(owner, changes, OWNER_EMAILS), OwnerProtectedError);
  }
});

test("the same changes are allowed on an ordinary account", () => {
  const staff = { role: "CASHIER", email: "cashier@example.com" };
  assert.doesNotThrow(() => assertNotOwner(staff, { status: "SUSPENDED" }, OWNER_EMAILS));
  assert.doesNotThrow(() => assertNotOwner(staff, { role: "STORE_MANAGER" }, OWNER_EMAILS));
});

test("an admin who is not the owner can be demoted by the owner", () => {
  const admin = { role: "SUPER_ADMIN", email: "admin@example.com" };
  assert.doesNotThrow(() => assertNotOwner(admin, { role: "CUSTOMER" }, OWNER_EMAILS));
  assert.doesNotThrow(() => assertNotOwner(admin, { status: "SUSPENDED" }, OWNER_EMAILS));
  assert.doesNotThrow(() => assertNotOwner(admin, { delete: true }, OWNER_EMAILS));
});
