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
  PENDING_PAYMENT: ["PAID", "CANCELLED"],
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
    select: { id: true, status: true, orderNo: true },
  });
  if (!order) return NextResponse.json({ message: "الطلب غير موجود في متجرك." }, { status: 404 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "حالة غير معروفة." }, { status: 400 });

  const next = parsed.data.status;
  if (!(ALLOWED[order.status] || []).includes(next)) {
    return NextResponse.json(
      { message: `لا يمكن تحويل الطلب من ${order.status} إلى ${next}.` },
      { status: 409 },
    );
  }

  await prisma.storeOrder.update({ where: { id: order.id }, data: { status: next } });
  await recordAudit({
    actorId: user.id,
    action: "STORE_ORDER_STATUS_CHANGED",
    targetType: "STORE",
    targetId: store.id,
    details: { orderNo: order.orderNo, from: order.status, to: next },
  });

  return NextResponse.json({ ok: true, status: next });
}
