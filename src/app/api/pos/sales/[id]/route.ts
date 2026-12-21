import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { buildRefundStockPlan } from "@/lib/pos-calculations.mjs";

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
    const sale = await prisma.$transaction(async (tx) => {
      const current = await tx.sale.findUnique({ where: { id }, include: { items: true } });
      if (!current) throw new Error("SALE_MISSING");
      if (current.status !== "COMPLETED") throw new Error("SALE_CLOSED");

      const nextStatus = parsed.data.action === "REFUND" ? "REFUNDED" : "VOIDED";
      const changed = await tx.sale.updateMany({
        where: { id, status: "COMPLETED" },
        data: { status: nextStatus, notes: parsed.data.note },
      });
      if (changed.count !== 1) throw new Error("SALE_CLOSED");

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
      return tx.sale.findUniqueOrThrow({ where: { id } });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      success: true,
      sale: { id: sale.id, invoiceNo: sale.invoiceNo, status: sale.status },
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "SALE_MISSING") return NextResponse.json({ message: "الفاتورة غير موجودة." }, { status: 404 });
    if (code === "SALE_CLOSED") return NextResponse.json({ message: "تم إغلاق أو معالجة هذه الفاتورة من قبل." }, { status: 409 });
    if (code === "PRODUCT_MISSING") return NextResponse.json({ message: "تعذر استرجاع المخزون لأن أحد المنتجات المرتبطة بالفاتورة غير موجود." }, { status: 409 });
    console.error("POS_SALE_REVERSAL_ERROR", error);
    return NextResponse.json({ message: "تعذر تنفيذ العملية." }, { status: 500 });
  }
}
