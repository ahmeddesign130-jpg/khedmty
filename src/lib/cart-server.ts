import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { CART_COOKIE, parseCart, priceCart } from "@/lib/cart.mjs";
import { PUBLIC_STORE } from "@/lib/public-store";

/**
 * The cart as the server sees it, priced from the database.
 *
 * Both the cart screen and the checkout call this, so what a customer is shown and
 * what they are charged come from the same rows. A product that has been hidden or
 * whose store is suspended simply drops out: it cannot be bought.
 */
export async function readCart() {
  const cookieStore = await cookies();
  const picked = parseCart(cookieStore.get(CART_COOKIE)?.value);

  if (picked.length === 0) {
    return { lines: [], goodsTotal: 0, deliveryFee: null, deliveryFeeConfigured: false, total: 0, dropped: [], changed: [], picked };
  }

  const products = await prisma.storefrontProduct.findMany({
    where: { id: { in: picked.map((line) => line.id) }, isPublished: true, store: PUBLIC_STORE },
    select: {
      id: true,
      name: true,
      price: true,
      unit: true,
      imageUrl: true,
      storeId: true,
      store: { select: { name: true, slug: true } },
    },
  });

  const settings = await prisma.platformSettings
    .findUnique({ where: { id: "main" }, select: { deliveryFeeFlat: true } })
    .catch(() => null);

  return { ...priceCart(picked, products, settings?.deliveryFeeFlat ?? null), picked };
}
