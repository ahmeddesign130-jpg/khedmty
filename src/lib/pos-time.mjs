/**
 * One clock and one money format for the POS.
 *
 * The shop runs on Cairo time; the server runs on UTC. Every "today", every
 * "this month" and every timestamp on a receipt has to be the shop's day, not
 * the server's, or the first two hours of the morning land in yesterday.
 *
 * Money is shown with Western digits and the currency written as EG, which is
 * the brand rule. Digits are forced with the -u-nu-latn Unicode extension so
 * the Arabic month names survive while the numbers stay readable on a till.
 */

export const STORE_TIME_ZONE = "Africa/Cairo";

const WALL_CLOCK = new Intl.DateTimeFormat("en-US", {
  timeZone: STORE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const DATE_TIME = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  timeZone: STORE_TIME_ZONE,
  dateStyle: "short",
  timeStyle: "short",
});

const DATE_ONLY = new Intl.DateTimeFormat("ar-EG-u-nu-latn", {
  timeZone: STORE_TIME_ZONE,
  dateStyle: "medium",
});

const MONEY = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function wallClock(date) {
  const parts = WALL_CLOCK.formatToParts(date);
  const value = (type) => Number(parts.find((part) => part.type === type).value);
  return {
    year: value("year"),
    month: value("month"),
    day: value("day"),
    hour: value("hour") % 24,
    minute: value("minute"),
    second: value("second"),
  };
}

/** How far the shop clock is ahead of UTC at that instant, in milliseconds. */
function zoneOffsetMs(date) {
  const wall = wallClock(date);
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  return asUtc - (date.getTime() - date.getMilliseconds());
}

/**
 * The UTC instant of a shop-local midnight. Two passes, because the offset at
 * the naive instant can belong to the other side of a daylight saving change.
 */
function shopMidnight(year, monthIndex, day) {
  const naive = Date.UTC(year, monthIndex, day);
  const firstPass = new Date(naive - zoneOffsetMs(new Date(naive)));
  return new Date(naive - zoneOffsetMs(firstPass));
}

/** Midnight at the start of the shop's day, as a UTC instant. */
export function startOfDay(date = new Date()) {
  const wall = wallClock(date);
  return shopMidnight(wall.year, wall.month - 1, wall.day);
}

/** Midnight at the start of the shop's month, as a UTC instant. */
export function startOfMonth(date = new Date()) {
  const wall = wallClock(date);
  return shopMidnight(wall.year, wall.month - 1, 1);
}

/** "1,234 EGP" */
export function formatMoney(amount) {
  return `${MONEY.format(Math.round(Number(amount) || 0))} EGP`;
}

/** "1,234", Western digits, no currency. */
export function formatNumber(value) {
  return MONEY.format(Math.round(Number(value) || 0));
}

/** Shop-local date and time, Western digits. */
export function formatDateTime(date) {
  return DATE_TIME.format(date instanceof Date ? date : new Date(date));
}


const DATE_TIME_LATIN = new Intl.DateTimeFormat("en-GB", {
  timeZone: STORE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * Shop-local date and time, in a left-to-right page.
 *
 * The Arabic format above is right for an Arabic page and unreadable inside a
 * left-to-right one: it came out as "25ص 10:13 ،2027/12/". Any screen that runs
 * left to right, whichever language it is written in, uses this one instead.
 */
export function formatDateTimeLatin(date) {
  return DATE_TIME_LATIN.format(date instanceof Date ? date : new Date(date)).replace(",", "");
}

/** Shop-local date, Western digits. */
export function formatDate(date) {
  return DATE_ONLY.format(date instanceof Date ? date : new Date(date));
}
