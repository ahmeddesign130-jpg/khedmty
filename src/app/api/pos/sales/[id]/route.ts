import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  assertReversalAllowed,
  buildRefundStockPlan,
  resolveRefundMoney,
} from "@/lib/pos-calculations.mjs";
import { buildAuditRecord } from "@/lib/pos-audit.mjs";
import { failureResponse } from "@/lib/api-failure.mjs";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!["SUPER_ADMIN", "STORE_MANAGER"].includes(user.role)) {
    return NextResponse.json({ message: "إلغاء أو استرجاع الفواتير للمدير فقط." }, { status: 403 });
  }

  const { id } = await params;
  const parsed = z.object({
    action: z.enum(["VOID", "REFUND"]),
    note: z.string().trim().min(3).max(500),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "اكتب سبب العملية بشكل صحيح." }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.sale.findUnique({
        where: { id },
        include: {
          items: true,
          payments: true,
          cashSession: { select: { id: true, closedAt: true } },
        },
      });
      if (!current) throw new Error("SALE_MISSING");
      if (current.status !== "COMPLETED") throw new Error("SALE_CLOSED");

      assertReversalAllowed({
        action: parsed.data.action,
        shiftClosed: Boolean(current.cashSession?.closedAt),
      });

      const { amount, method } = resolveRefundMoney({
        total: current.total,
        payments: current.payments,
      });

      // Cash can only leave a drawer that is open, so a cash reversal needs the
      // manager's own shift. Card and wallet reversals do not touch the drawer.
      const openSession = await tx.cashSession.findFirst({
        where: { userId: user.id, closedAt: null },
        select: { id: true },
      });
      if (method === "CASH" && !openSession) throw new Error("CASH_SESSION_REQUIRED");

      const nextStatus = parsed.data.action === "REFUND" ? "REFUNDED" : "VOIDED";
      const changed = await tx.sale.updateMany({
        where: { id, status: "COMPLETED" },
        data: { status: nextStatus },
      });
      if (changed.count !== 1) throw new Error("SALE_CLOSED");

      const refund = await tx.saleRefund.create({
        data: {
          saleId: current.id,
          kind: parsed.data.action,
          amount,
          method,
          reason: parsed.data.note,
          actorId: user.id,
          cashSessionId: openSession?.id ?? null,
        },
      });

      const productIds = [...new Set(current.items.map((item) => item.productId))];
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, stockQuantity: true },
      });
      const currentStockByProductId = Object.fromEntries(
        products.map((product) => [product.id, product.stockQuantity]),
      );
      const stockPlan = buildRefundStockPlan({ saleItems: current.items, currentStockByProductId });

      for (const step of stockPlan) {
        await tx.product.update({
          where: { id: step.productId },
          data: { stockQuantity: { increment: step.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: step.productId,
            actorId: user.id,
            type: "RETURN_IN",
            quantity: step.quantity,
            beforeQty: step.beforeQty,
            afterQty: step.afterQty,
            reference: current.invoiceNo,
            note: parsed.data.note,
          },
        });
      }

      await tx.auditLog.create({
        data: buildAuditRecord({
          action: parsed.data.action === "REFUND" ? "POS_SALE_REFUNDED" : "POS_SALE_VOIDED",
          actorId: user.id,
          targetType: "SALE",
          targetId: current.id,
          details: {
            invoiceNo: current.invoiceNo,
            amount,
            method,
            reason: parsed.data.note,
            originalTotal: current.total,
            originalDiscount: current.discount,
            refundId: refund.id,
            drawerSessionId: openSession?.id ?? null,
            saleSessionId: current.cashSession?.id ?? null,
          },
        }),
      });

      return { sale: await tx.sale.findUniqueOrThrow({ where: { id } }), refund };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      success: true,
      sale: { id: result.sale.id, invoiceNo: result.sale.invoiceNo, status: result.sale.status },
      refund: { id: result.refund.id, amount: result.refund.amount, method: result.refund.method },
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const known: Record<string, { message: string; status: number }> = {
      SALE_MISSING: { message: "الفاتورة غير موجودة.", status: 404 },
      SALE_CLOSED: { message: "تم إغلاق أو معالجة هذه الفاتورة من قبل.", status: 409 },
      SHIFT_CLOSED: {
        message: "هذه الفاتورة من وردية مغلقة، فلا يمكن إلغاؤها. استخدم المرتجع بدلًا من الإلغاء.",
        status: 409,
      },
      CASH_SESSION_REQUIRED: { message: "افتح وردية الكاشير أولًا لتسجيل مرتجع نقدي.", status: 409 },
      PAYMENT_MISSING: {
        message: "لا يوجد سداد مسجل على هذه الفاتورة، فتعذر تحديد المبلغ المرتجع.",
        status: 409,
      },
      PRODUCT_MISSING: {
        message: "تعذر استرجاع المخزون لأن أحد المنتجات المرتبطة بالفاتورة غير موجود.",
        status: 409,
      },
    };
    const match = known[code];
    if (match) return NextResponse.json({ message: match.message }, { status: match.status });
    console.error("POS_SALE_REVERSAL_ERROR", error);
    return failureResponse(error, { label: "pos/sales/[id]", message: "تعذر تنفيذ العملية." });
  }
}
