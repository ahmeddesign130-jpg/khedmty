"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dispatchToMandeb } from "@/lib/delivery-chain";

/**
 * The merchant sends an order into the chain.
 *
 * The order must belong to the signed-in account's store, and the governorate
 * must be one the store actually delivers to. Neither is taken on trust from the
 * form.
 */
export async function dispatchOrder(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/merchant/orders");
  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, governorates: { where: { isActive: true }, select: { governorate: { select: { id: true, nameAr: true } } } } },
  });
  if (!store) return;

  const orderId = String(formData.get("orderId") || "");
  const governorate = String(formData.get("governorate") || "");
  if (!orderId || !governorate) return;
  if (!store.governorates.some((area) => area.governorate.id === governorate)) return;

  const order = await prisma.storeOrder.findUnique({ where: { id: orderId }, select: { storeId: true } });
  if (!order || order.storeId !== store.id) return;

  await dispatchToMandeb(orderId, governorate);
  revalidatePath("/merchant/orders");
}
