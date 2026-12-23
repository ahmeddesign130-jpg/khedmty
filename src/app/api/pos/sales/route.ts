import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  assertDiscountAllowed,
  assertPaymentCoversTotal,
  assertStockAvailable,
  computeChangeAmount,
  computeSaleTotals,
} from "@/lib/pos-calculations.mjs";
import { buildAuditRecord } from "@/lib/pos-audit.mjs";
import { failureResponse } from "@/lib/api-failure.mjs";

export const dynamic = "force-dynamic";
const saleSchema = z.object({
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(10000) })).min(1).max(80),
  discount: z.number().int().min(0).max(100000000).default(0),
  paid: z.number().int().min(0).max(100000000),
  method: z.enum(["CASH", "CARD", "WALLET", "INSTAPAY"]).default("CASH"),
  customerName: z.string().trim().max(100).optional(),
  customerPhone: z.string().trim().max(25).optional(),
});
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!["SUPER_ADMIN", "STORE_MANAGER", "CASHIER"].includes(user.role)) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });
  const parsed = saleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "بيانات الفاتورة غير صحيحة." }, { status: 400 });
  const settings = await prisma.storeSettings.findUnique({
    where: { id: "main" },
    select: { taxRate: true, maxCashierDiscountPercent: true },
  });
  const taxRate = settings?.taxRate || 0;
  const maxCashierDiscountPercent = settings?.maxCashierDiscountPercent ?? 10;
  try {
    const sale = await prisma.$transaction(async (tx) => {
      const activeSession = await tx.cashSession.findFirst({ where: { userId: user.id, closedAt: null }, select: { id: true } });
      if (!activeSession) throw new Error("CASH_SESSION_REQUIRED");
      const ids = [...new Set(parsed.data.items.map((item) => item.productId))];
      const products = await tx.product.findMany({ where: { id: { in: ids }, isActive: true } });
      if (products.length !== ids.length) throw new Error("PRODUCT_UNAVAILABLE");
      const byId = new Map(products.map((product) => [product.id, product]));
      const lines = parsed.data.items.map((item) => {
        const product = byId.get(item.productId)!;
        assertStockAvailable({ stockQuantity: product.stockQuantity, quantity: item.quantity });
        return { product, quantity: item.quantity, lineTotal: product.salePrice * item.quantity };
      });
      const { subtotal, tax, total } = computeSaleTotals({
        lines,
        discount: parsed.data.discount,
        taxRate,
      });
      assertDiscountAllowed({
        role: user.role,
        discount: parsed.data.discount,
        subtotal,
        maxCashierDiscountPercent,
      });
      assertPaymentCoversTotal({ paid: parsed.data.paid, total, method: parsed.data.method });
      const invoiceNo = `POS-${Date.now()}-${crypto.randomUUID().slice(0, 5).toUpperCase()}`;
      const cashSession = activeSession;
      const created = await tx.sale.create({ data: {
        invoiceNo, customerName: parsed.data.customerName || null, customerPhone: parsed.data.customerPhone || null,
        subtotal, discount: parsed.data.discount, tax, total, paid: parsed.data.paid,
        changeAmount: computeChangeAmount({ method: parsed.data.method, paid: parsed.data.paid, total }),
        createdById: user.id, cashSessionId: cashSession?.id || null,
        items: { create: lines.map(({ product, quantity, lineTotal }) => ({ productId: product.id, productName: product.name, sku: product.sku, quantity, unitPrice: product.salePrice, unitCost: product.costPrice, lineTotal })) },
        payments: { create: { method: parsed.data.method, amount: total } },
      } });
      for (const { product, quantity } of lines) {
        const update = await tx.product.updateMany({ where: { id: product.id, stockQuantity: { gte: quantity } }, data: { stockQuantity: { decrement: quantity } } });
        if (update.count !== 1) throw new Error("INSUFFICIENT_STOCK");
        await tx.stockMovement.create({ data: { productId: product.id, actorId: user.id, type: "SALE", quantity, beforeQty: product.stockQuantity, afterQty: product.stockQuantity - quantity, reference: created.invoiceNo } });
      }
      await tx.auditLog.create({
        data: buildAuditRecord({
          action: "POS_SALE_CREATED",
          actorId: user.id,
          targetType: "SALE",
          targetId: created.id,
          details: {
            invoiceNo: created.invoiceNo,
            subtotal,
            discount: parsed.data.discount,
            tax,
            total,
            method: parsed.data.method,
            lineCount: lines.length,
            unitCount: lines.reduce((sum, line) => sum + line.quantity, 0),
            cashSessionId: cashSession?.id || null,
          },
        }),
      });
      return created;
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ success: true, sale: { id: sale.id, invoiceNo: sale.invoiceNo, createdAt: sale.createdAt, subtotal: sale.subtotal, discount: sale.discount, tax: sale.tax, total: sale.total, paid: sale.paid, changeAmount: sale.changeAmount } }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const messages: Record<string, string> = {
      CASH_SESSION_REQUIRED: "افتح وردية الكاشير أولًا قبل تسجيل البيع.",
      PRODUCT_UNAVAILABLE: "أحد المنتجات لم يعد متاحًا.",
      INSUFFICIENT_STOCK: "الكمية المتاحة في المخزون لا تكفي.",
      INVALID_DISCOUNT: "الخصم أكبر من قيمة الفاتورة.",
      INSUFFICIENT_PAYMENT: "المبلغ المدفوع أقل من إجمالي الفاتورة.",
      NON_CASH_EXACT: "في الدفع الإلكتروني أدخل قيمة الفاتورة بالضبط؛ لا يوجد باقي نقدي.",
    };
    if (code === "DISCOUNT_LIMIT") {
      return NextResponse.json({
        message: `الحد الأقصى للخصم المسموح لك ${maxCashierDiscountPercent}% من قيمة الفاتورة. اطلب من المدير تطبيق خصم أكبر.`,
      }, { status: 403 });
    }
    if (messages[code]) return NextResponse.json({ message: messages[code] }, { status: 409 });
    console.error("POS_CREATE_SALE_ERROR", error);
    return failureResponse(error, { label: "pos/sales", message: "تعذر إتمام عملية البيع. حاول مرة أخرى." });
  }
}
