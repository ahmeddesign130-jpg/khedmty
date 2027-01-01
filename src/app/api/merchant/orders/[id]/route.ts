import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { sameOrigin } from "@/lib/request-guard.mjs";

export const dynamic = "force-dynamic";

/**
 * A merchant moves his own order along, one step at a time.
 *
 * The order is resolved through the signed-in merchant's store, so no request
 * carries a store id. Only the transitions that make sense from the current
 * state are accepted, so an order cannot jump from "awaiting payment" to
 * "delivered" or be cancelled after it was delivered.
 */
const ALLOWED: Record<string, string[]> = {
  // A cash order is confirmed by the merchant and its money stays due until the
  // courier hands it over; only an online order is confirmed as paid here.
  PENDING_PAYMENT: ["PAID", "PREPARING", "CANCELLED"],
  PAID: ["PREPARING", "CANCELLED", "REFUNDED"],
  PREPARING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "DELIVERY_REFUSED"],
  DELIVERY_REFUSED: ["RETURNED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

const bodySchema = z.object({ status: z.enum(["PAID", "PREPARING", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REFUNDED", "DELIVERY_REFUSED", "RETURNED"]) });

/** The merchant's share of this order, the one settlement every order carries. */
async function settleMerchant(orderId: string, amount: number, state: string, collected: boolean) {
  await prisma.orderSettlement.upsert({
    where: { orderId_party: { orderId, party: "MERCHANT" } },
    create: { orderId, party: "MERCHANT", amount, state, collectedAt: collected ? new Date() : null },
    update: { amount, state, collectedAt: collected ? new Date() : null },
  });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && !sameOrigin(origin, host)) return NextResponse.json({ message: "طلب غير صالح." }, { status: 403 });

  const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true } });
  if (!store) return NextResponse.json({ message: "لا يوجد متجر لهذا الحساب." }, { status: 403 });

  const { id } = await params;
  const order = await prisma.storeOrder.findFirst({
    where: { id, storeId: store.id },
    select: { id: true, status: true, orderNo: true, total: true, paymentMethod: true },
  });
  if (!order) return NextResponse.json({ message: "الطلب غير موجود في متجرك." }, { status: 404 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "حالة غير معروفة." }, { status: 400 });

  const next = parsed.data.status;
  const isCash = order.paymentMethod === "CASH";
  if (next === "PAID" && isCash) {
    return NextResponse.json(
      { message: "الطلب كاش: يتأكد الطلب مش الدفع، والفلوس تتقبض عند التسليم." },
      { status: 409 },
    );
  }
  if (next === "PREPARING" && order.status === "PENDING_PAYMENT" && !isCash) {
    return NextResponse.json(
      { message: "الطلب أونلاين: لازم يتأكد الدفع الأول." },
      { status: 409 },
    );
  }
  if (!(ALLOWED[order.status] || []).includes(next)) {
    return NextResponse.json(
      { message: `لا يمكن تحويل الطلب من ${order.status} إلى ${next}.` },
      { status: 409 },
    );
  }

  await prisma.storeOrder.update({ where: { id: order.id }, data: { status: next } });

  // The records follow the money, not the label on the screen: an online order is
  // collected when its payment is confirmed, a cash order only when it is handed
  // over, and a cash order that is confirmed but not yet delivered keeps an open
  // settlement until the courier takes the money at the door.
  if (next === "PAID") {
    await settleMerchant(order.id, order.total, "COLLECTED", true);
    await prisma.orderMoneyEvent.create({
      data: { orderId: order.id, kind: "ONLINE_PAYMENT_CONFIRMED", amount: order.total, fromParty: "CUSTOMER", toParty: "MERCHANT", method: order.paymentMethod, actorId: user.id },
    });
  }
  if (next === "PREPARING" && order.status === "PENDING_PAYMENT" && isCash) {
    await settleMerchant(order.id, order.total, "PENDING", false);
    await prisma.orderMoneyEvent.create({
      data: { orderId: order.id, kind: "CASH_DUE_ON_DELIVERY", amount: order.total, fromParty: "CUSTOMER", toParty: "MERCHANT", method: "CASH", actorId: user.id },
    });
  }
  if (next === "DELIVERED" && isCash) {
    await settleMerchant(order.id, order.total, "COLLECTED", true);
    await prisma.orderMoneyEvent.create({
      data: { orderId: order.id, kind: "CASH_COLLECTED", amount: order.total, fromParty: "CUSTOMER", toParty: "MERCHANT", method: "CASH", actorId: user.id },
    });
  }
  if (next === "CANCELLED" || next === "REFUNDED") {
    await prisma.orderSettlement.updateMany({ where: { orderId: order.id, party: "MERCHANT", state: "PENDING" }, data: { state: "WAIVED" } });
  }

  await recordAudit({
    actorId: user.id,
    action: "STORE_ORDER_STATUS_CHANGED",
    targetType: "STORE",
    targetId: store.id,
    details: { orderNo: order.orderNo, from: order.status, to: next },
  });

  return NextResponse.json({ ok: true, status: next });
}
