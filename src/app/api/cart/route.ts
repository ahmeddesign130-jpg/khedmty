import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { sameOrigin } from "@/lib/request-guard.mjs";
import { addLine, CART_COOKIE, cartCount, parseCart, removeLine, serialiseCart, setQuantity } from "@/lib/cart.mjs";

export const dynamic = "force-dynamic";

/**
 * The cart's only writer.
 *
 * It stores what the customer picked and nothing else: no prices, no totals. The
 * cookie is opaque to the customer and is read again at checkout, where every
 * price comes from the database.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && !sameOrigin(origin, host)) {
    return NextResponse.json({ message: "طلب غير صالح." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const action = String(body?.action || "add");
  const productId = String(body?.productId || "");
  const quantity = Number(body?.quantity ?? 1);
  const seenPrice = body?.seenPrice;
  const seenName = body?.seenName;

  const cookieStore = await cookies();
  const current = parseCart(cookieStore.get(CART_COOKIE)?.value);

  let next = current;
  if (action === "add") next = addLine(current, productId, quantity, seenPrice, seenName);
  else if (action === "set") next = setQuantity(current, productId, quantity);
  else if (action === "remove") next = removeLine(current, productId);
  else if (action === "clear") next = [];
  else return NextResponse.json({ message: "إجراء غير معروف." }, { status: 400 });

  cookieStore.set(CART_COOKIE, serialiseCart(next), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });

  return NextResponse.json({ ok: true, count: cartCount(next), lines: next.length });
}
