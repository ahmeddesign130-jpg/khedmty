import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { sameOrigin } from "@/lib/request-guard.mjs";

export const dynamic = "force-dynamic";

/**
 * The store quotes the delivery price for one order.
 *
 * Delivery is not a platform-wide number: it depends on the address, the city and
 * what the store has to carry, so the store answers it per order. Until it does,
 * the order waits in AWAITING_DELIVERY and no money is expected. Quoting it moves
 * the order to PENDING_PAYMENT with the full total the customer then sees.
 */
const bodySchema = z.object({ deliveryFee: z.coerce.number().int().min(0).max(100000) });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Sign in first." }, { status: 401 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && !sameOrigin(origin, host)) return NextResponse.json({ message: "Invalid request." }, { status: 403 });

  const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true } });
  if (!store) return NextResponse.json({ message: "This account has no store." }, { status: 403 });

  const { id } = await params;
  const order = await prisma.storeOrder.findFirst({
    where: { id, storeId: store.id },
    select: { id: true, status: true, orderNo: true, goodsTotal: true },
  });
  if (!order) return NextResponse.json({ message: "That order is not in your store." }, { status: 404 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Enter a delivery price in whole pounds." }, { status: 400 });

  if (order.status !== "AWAITING_DELIVERY" && order.status !== "PENDING_PAYMENT") {
    return NextResponse.json({ message: "The delivery price can no longer be changed on this order." }, { status: 409 });
  }

  const deliveryFee = parsed.data.deliveryFee;
  const updated = await prisma.storeOrder.update({
    where: { id: order.id },
    data: {
      deliveryFee,
      total: order.goodsTotal + deliveryFee,
      status: "PENDING_PAYMENT",
    },
    select: { id: true, status: true, deliveryFee: true, total: true },
  });

  await recordAudit({
    actorId: user.id,
    action: "STORE_ORDER_DELIVERY_QUOTED",
    targetType: "STORE",
    targetId: store.id,
    details: { orderNo: order.orderNo, deliveryFee, total: updated.total },
  });

  return NextResponse.json({ ok: true, order: updated });
}
