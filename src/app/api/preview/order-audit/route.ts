import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPreviewBuild } from "@/lib/preview-db.mjs";

export const dynamic = "force-dynamic";

/**
 * Preview only: the records behind one order.
 *
 * A screen saying "sale recorded" is not proof. This reads back the order, its
 * lines, its settlement rows and its money events so a counter sale can be
 * checked against what an online order writes. It refuses to answer anywhere
 * that is not a preview build.
 */
export async function GET(request: Request) {
  if (!isPreviewBuild()) return NextResponse.json({ message: "Preview only." }, { status: 404 });
  const orderNo = new URL(request.url).searchParams.get("orderNo") || "";
  const order = await prisma.storeOrder.findUnique({
    where: { orderNo },
    select: {
      orderNo: true,
      status: true,
      goodsTotal: true,
      total: true,
      paymentMethod: true,
      customerId: true,
      placedAt: true,
      store: { select: { name: true } },
      lines: { select: { nameSnapshot: true, quantity: true, unitPrice: true, lineTotal: true } },
      settlements: { select: { party: true, amount: true, state: true } },
      moneyEvents: { select: { kind: true, amount: true, method: true } },
      dispatch: {
        select: {
          governorate: true,
          mandebOfferedAt: true, mandebAcceptedAt: true, mandebRejectedAt: true, mandebTakenAt: true,
          deliveryOfferedAt: true, deliveryAcceptedAt: true, deliveryRejectedAt: true, deliveryTakenAt: true,
          handedAt: true, deliveredAt: true, refusedAt: true,
        },
      },
    },
  });
  if (!order) return NextResponse.json({ message: "No such order." }, { status: 404 });
  return NextResponse.json(order);
}
