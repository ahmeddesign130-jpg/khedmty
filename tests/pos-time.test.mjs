import test from "node:test";
import assert from "node:assert/strict";
import {
  formatMoney,
  formatNumber,
  startOfDay,
  startOfMonth,
  STORE_TIME_ZONE,
} from "../src/lib/pos-time.mjs";

const iso = (date) => date.toISOString();

test("the shop runs on Cairo time", () => {
  assert.equal(STORE_TIME_ZONE, "Africa/Cairo");
});

test("an instant after Cairo midnight belongs to the new shop day, not the UTC day", () => {
  const start = startOfDay(new Date("2026-12-20T22:30:00Z"));
  assert.equal(iso(start), "2026-12-20T22:00:00.000Z");
});

test("an instant before Cairo midnight stays in the previous shop day", () => {
  const start = startOfDay(new Date("2026-12-20T21:30:00Z"));
  assert.equal(iso(start), "2026-12-19T22:00:00.000Z");
});

test("the day boundary follows daylight saving, which Egypt observes in summer", () => {
  const start = startOfDay(new Date("2026-07-15T22:30:00Z"));
  assert.equal(iso(start), "2026-07-15T21:00:00.000Z");
});

test("a shop day that starts in one month and a UTC day in another still lands correctly", () => {
  const instant = new Date("2026-12-31T23:30:00Z");
  assert.equal(iso(startOfDay(instant)), "2026-12-31T22:00:00.000Z");
  assert.equal(iso(startOfMonth(instant)), "2026-12-31T22:00:00.000Z");
});

test("the month start is the shop first of the month, not UTC's", () => {
  const start = startOfMonth(new Date("2026-12-15T12:00:00Z"));
  assert.equal(iso(start), "2026-11-30T22:00:00.000Z");
});

test("a day start is never after the instant it was computed from", () => {
  for (const isoDate of [
    "2026-01-01T00:00:00Z",
    "2026-04-24T23:59:59Z",
    "2026-10-29T00:00:01Z",
    "2026-07-01T12:00:00Z",
  ]) {
    const instant = new Date(isoDate);
    assert.ok(startOfDay(instant) <= instant, `start of day after instant for ${isoDate}`);
  }
});

test("money is Western digits with the currency written as ج.م", () => {
  assert.equal(formatMoney(1234), "1,234 ج.م");
  assert.equal(formatMoney(0), "0 ج.م");
  assert.equal(formatMoney(-250), "-250 ج.م");
  assert.equal(formatMoney(99.6), "100 ج.م");
  assert.equal(formatMoney(null), "0 ج.م");
});

test("money never renders Arabic-Indic digits", () => {
  assert.match(formatMoney(1234567), /^[0-9,]+ ج\.م$/);
});

test("plain numbers use the same digit style", () => {
  assert.equal(formatNumber(4200), "4,200");
});
