"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { storeForAccount } from "@/lib/store-scope";

export type CounterSaleLine = { productId: string; quantity: number };
export type CounterSaleResult = { ok: boolean; message: string; orderNo?: string };

/**
 * A sale at the counter.
 *
 * The store is the one the signed-in account owns, resolved here and never taken
 * from the browser. The prices come from the product rows, not from the form, so
 * a tampered page cannot sell a 450-pound charger for one pound. The order is a
 * normal store order with no customer — that is what a counter sale is — and it
 * writes the same lines, the same ledger rows and the same money event an online
 * order writes, so the two never fork.
 */
export async function recordCounterSale(lines: CounterSaleLine[]): Promise<CounterSaleResult> {
  const scoped = await storeForAccount();
  if (!scoped) return { ok: false, message: "Sign in to use the till." };
  if (!scoped.store) return { ok: false, message: "This account has no store, so there is no till to sell from." };
  const store = scoped.store;

  const wanted = lines
    .map((line) => ({ productId: String(line.productId || ""), quantity: Math.trunc(Number(line.quantity) || 0) }))
    .filter((line) => line.productId && line.quantity > 0);
  if (wanted.length === 0) return { ok: false, message: "Add at least one product to the sale." };

  const products = await prisma.storefrontProduct.findMany({
    where: { storeId: store.id, id: { in: wanted.map((line) => line.productId) } },
    select: { id: true, name: true, unit: true, price: true },
  });
  if (products.length !== new Set(wanted.map((line) => line.productId)).size) {
    return { ok: false, message: "One of those products is not on this store." };
  }

  const resolved = wanted.map((line) => {
    const product = products.find((row) => row.id === line.productId)!;
    return {
      storefrontProductId: product.id,
      nameSnapshot: product.name,
      unitSnapshot: product.unit,
      unitPrice: product.price,
      quantity: line.quantity,
      lineTotal: product.price * line.quantity,
    };
  });
  const goodsTotal = resolved.reduce((sum, line) => sum + line.lineTotal, 0);
  if (goodsTotal <= 0) return { ok: false, message: "The sale has no total." };

  const order = await prisma.$transaction(async (tx) => {
    const sequence = await tx.numberSequence.upsert({
      where: { scope: "store-order" },
      create: { scope: "store-order", next: 1 },
      update: { next: { increment: 1 } },
    });
    const orderNo = `TG-${String(sequence.next).padStart(6, "0")}`;
    return tx.storeOrder.create({
      data: {
        orderNo,
        storeId: store.id,
        customerId: null,
        goodsTotal,
        deliveryFee: null,
        total: goodsTotal,
        status: "PAID",
        paymentMethod: "CASH",
        lines: { create: resolved },
      },
      select: { id: true, orderNo: true },
    });
  });

  await prisma.$transaction([
    prisma.orderSettlement.createMany({
      data: ["MERCHANT", "MANDOUB", "DELIVERY", "PLATFORM"].map((party) => ({
        orderId: order.id,
        party,
        state: "PENDING" as const,
      })),
      skipDuplicates: true,
    }),
    prisma.orderMoneyEvent.create({
      data: {
        orderId: order.id,
        kind: "COUNTER_SALE",
        amount: goodsTotal,
        method: "CASH",
        actorId: scoped.user.id,
        note: "Paid at the counter.",
      },
    }),
  ]);

  revalidatePath("/merchant/till");
  revalidatePath("/merchant/orders");
  return { ok: true, message: `Sale ${order.orderNo} recorded.`, orderNo: order.orderNo };
}
