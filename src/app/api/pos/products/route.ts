import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { buildAuditRecord } from "@/lib/pos-audit.mjs";

export const dynamic = "force-dynamic";
const allowed = ["SUPER_ADMIN", "STORE_MANAGER", "CASHIER"];
const productSchema = z.object({
  sku: z.string().trim().min(1).max(40),
  barcode: z.string().trim().max(80).optional().or(z.literal("")),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  unit: z.string().trim().min(1).max(20).default("قطعة"),
  costPrice: z.coerce.number().int().min(0).max(100000000),
  salePrice: z.coerce.number().int().min(1).max(100000000),
  stockQuantity: z.coerce.number().int().min(0).max(10000000),
  minStock: z.coerce.number().int().min(0).max(10000000).default(0),
  categoryId: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!allowed.includes(user.role)) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });
  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
  const productSelect = { id: true, sku: true, barcode: true, name: true, unit: true, costPrice: true, salePrice: true, stockQuantity: true, minStock: true, category: { select: { name: true } } } as const;
  const exactBarcodeProduct = q ? await prisma.product.findFirst({ where: { barcode: q, isActive: true }, select: productSelect }) : null;
  const products = await prisma.product.findMany({
    where: { isActive: true, ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { sku: { contains: q, mode: "insensitive" as const } }, { barcode: { contains: q } }] } : {}) },
    select: productSelect,
    orderBy: { name: "asc" },
    take: 150,
  });
  const orderedProducts = exactBarcodeProduct ? [exactBarcodeProduct, ...products.filter((product) => product.id !== exactBarcodeProduct.id)] : products;
  const settings = await prisma.storeSettings.findUnique({ where: { id: "main" }, select: { taxRate: true, storeName: true, phone: true, address: true, receiptNote: true } });
  const safeProducts = user.role === "CASHIER" ? orderedProducts.map((product) => ({ id: product.id, sku: product.sku, barcode: product.barcode, name: product.name, unit: product.unit, salePrice: product.salePrice, stockQuantity: product.stockQuantity, minStock: product.minStock, category: product.category })) : orderedProducts;
  return NextResponse.json({ products: safeProducts, settings: { taxRate: settings?.taxRate || 0, storeName: settings?.storeName || "خِدمتي POS", phone: settings?.phone || "", address: settings?.address || "", receiptNote: settings?.receiptNote || "" } }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!["SUPER_ADMIN", "STORE_MANAGER"].includes(user.role)) return NextResponse.json({ message: "إضافة المنتجات للمدير فقط." }, { status: 403 });
  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "راجع بيانات المنتج والأسعار والكميات." }, { status: 400 });
  const data = parsed.data;
  try {
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({ data: {
        sku: data.sku, barcode: data.barcode || null, name: data.name, description: data.description || null,
        unit: data.unit, costPrice: data.costPrice, salePrice: data.salePrice, stockQuantity: data.stockQuantity, minStock: data.minStock, categoryId: data.categoryId || null,
      } });
      if (data.stockQuantity > 0) await tx.stockMovement.create({ data: { productId: created.id, actorId: user.id, type: "ADJUSTMENT_IN", quantity: data.stockQuantity, beforeQty: 0, afterQty: data.stockQuantity, note: "رصيد افتتاحي عند إنشاء المنتج" } });
      await tx.auditLog.create({
        data: buildAuditRecord({
          action: "POS_PRODUCT_CREATED",
          actorId: user.id,
          targetType: "PRODUCT",
          targetId: created.id,
          details: {
            sku: created.sku,
            name: created.name,
            costPrice: created.costPrice,
            salePrice: created.salePrice,
            openingStock: created.stockQuantity,
          },
        }),
      });
      return created;
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("POS_CREATE_PRODUCT_ERROR", error);
    return NextResponse.json({ message: "تعذر حفظ المنتج. تأكد أن كود المنتج والباركود غير مستخدمين." }, { status: 409 });
  }
}
