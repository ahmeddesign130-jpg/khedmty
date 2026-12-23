/**
 * The cart, kept in one cookie.
 *
 * A cart is a list of product ids and quantities. It never carries a price: the
 * price of a product is whatever the database says at the moment the order is
 * written, so a customer cannot edit a cookie into a cheaper order. Nothing in
 * here is trusted for money; it only says what the person picked.
 */

export const CART_COOKIE = "tg_cart";
export const CART_MAX_LINES = 20;
export const CART_MAX_QUANTITY = 99;

/**
 * A cart line: a product, how many, and what the customer was shown when they
 * added it. The seen price and name are not used for money - the order is priced
 * from the database - they exist so a change can be said out loud instead of
 * quietly becoming a different order.
 */
export function normaliseLine(id, quantity, seenPrice, seenName) {
  if (typeof id !== "string" || id.length < 5 || id.length > 40) return null;
  const qty = Math.trunc(Number(quantity));
  if (!Number.isFinite(qty) || qty < 1) return null;
  const price = Math.trunc(Number(seenPrice));
  const line = { id, quantity: Math.min(qty, CART_MAX_QUANTITY) };
  if (Number.isFinite(price) && price >= 0) line.seenPrice = price;
  if (typeof seenName === "string" && seenName.trim()) line.seenName = seenName.trim().slice(0, 120);
  return line;
}

/** Read a cart out of the cookie value. Anything unreadable is an empty cart. */
export function parseCart(raw) {
  if (!raw) return [];
  let data;
  try {
    data = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const lines = [];
  for (const entry of data) {
    const line = normaliseLine(entry?.id, entry?.quantity, entry?.seenPrice, entry?.seenName);
    if (line && !lines.some((existing) => existing.id === line.id)) lines.push(line);
    if (lines.length >= CART_MAX_LINES) break;
  }
  return lines;
}

/** Write a cart into a cookie value. */
export function serialiseCart(lines) {
  const clean = [];
  for (const entry of lines || []) {
    const line = normaliseLine(entry?.id, entry?.quantity, entry?.seenPrice, entry?.seenName);
    if (line && !clean.some((existing) => existing.id === line.id)) clean.push(line);
    if (clean.length >= CART_MAX_LINES) break;
  }
  return Buffer.from(JSON.stringify(clean), "utf8").toString("base64url");
}

/** Add a product, or add to what is already in the cart. */
export function addLine(lines, id, quantity = 1, seenPrice, seenName) {
  const line = normaliseLine(id, quantity, seenPrice, seenName);
  if (!line) return lines || [];
  const next = [...(lines || [])];
  const at = next.findIndex((entry) => entry.id === line.id);
  if (at === -1) next.push(line);
  else next[at] = { id: line.id, quantity: Math.min(next[at].quantity + line.quantity, CART_MAX_QUANTITY) };
  return next.slice(0, CART_MAX_LINES);
}

/** Set a line's quantity, and remove it when that quantity is zero. */
export function setQuantity(lines, id, quantity) {
  const qty = Math.trunc(Number(quantity));
  if (!Number.isFinite(qty) || qty < 1) return (lines || []).filter((entry) => entry.id !== id);
  const line = normaliseLine(id, qty);
  if (!line) return lines || [];
  return (lines || []).map((entry) => (entry.id === line.id ? line : entry));
}

export function removeLine(lines, id) {
  return (lines || []).filter((entry) => entry.id !== id);
}

export function cartCount(lines) {
  return (lines || []).reduce((sum, entry) => sum + entry.quantity, 0);
}

/**
 * The order total, computed from what the database says, never from the browser.
 *
 * Two things are reported rather than swallowed, because a customer must not be
 * handed a different order than the one they thought they were placing:
 *   dropped - the product is no longer buyable (unpublished, or its store was
 *             suspended or taken down), so it cannot be in the order at all;
 *   changed - the price is not the price they were shown when they added it.
 * The caller decides what to do with them; this function never hides them.
 * @param {number|null} deliveryFee the platform fee, or null when nobody set it
 */
export function priceCart(lines, products, deliveryFee = null) {
  const byId = new Map((products || []).map((product) => [product.id, product]));
  const priced = [];
  const dropped = [];
  const changed = [];

  for (const line of lines || []) {
    const product = byId.get(line.id);
    if (!product) {
      dropped.push({ productId: line.id, name: line.seenName || "منتج" });
      continue;
    }
    const unitPrice = Math.trunc(product.price);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      dropped.push({ productId: line.id, name: product.name });
      continue;
    }
    if (Number.isFinite(line.seenPrice) && line.seenPrice !== unitPrice) {
      changed.push({ productId: product.id, name: product.name, was: line.seenPrice, now: unitPrice });
    }
    priced.push({
      productId: product.id,
      name: product.name,
      unit: product.unit || "قطعة",
      unitPrice,
      quantity: line.quantity,
      lineTotal: unitPrice * line.quantity,
      storeId: product.storeId,
      storeName: product.store?.name || "",
    });
  }

  const goodsTotal = priced.reduce((sum, line) => sum + line.lineTotal, 0);
  // An unset fee stays null: it is not free, it is undecided, and checkout must say
  // so rather than complete an order on a price nobody set.
  const configured = Number.isFinite(Number(deliveryFee)) && deliveryFee !== null;
  const fee = configured && goodsTotal > 0 ? Math.max(0, Math.trunc(Number(deliveryFee))) : null;
  return {
    lines: priced,
    goodsTotal,
    deliveryFee: fee,
    deliveryFeeConfigured: configured,
    total: goodsTotal + (fee ?? 0),
    dropped,
    changed,
  };
}
