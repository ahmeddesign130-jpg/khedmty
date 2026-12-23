import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin } from "@/lib/request-guard.mjs";

export const dynamic = "force-dynamic";

/**
 * A merchant's own product list.
 *
 * Every call resolves the store from the signed-in account, so a merchant can
 * only ever read or change his own catalogue: there is no store id in the
 * request to swap. A product is unpublished until the merchant publishes it,
 * and only published products appear on the store page.
 */

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).optional(),
  unit: z.string().trim().max(20).optional(),
  price: z.coerce.number().int().min(1).max(1_000_000),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine((value) => value === "" || /^https:\/\//i.test(value), "صورة المنتج يجب أن تكون رابطاً عاماً يبدأ بـ https.")
    .optional(),
  isPublished: z.boolean().optional(),
  // The marketplace category the product is filed under. Checked against the
  // live list below, so a stale or invented id is refused rather than stored.
  categoryId: z.string().trim().max(40).nullable().optional(),
});

/** A category is usable only when it exists and is still active. */
async function usableCategory(id: string | null | undefined) {
  if (!id) return { ok: true as const, id: null };
  const found = await prisma.category.findFirst({ where: { id, isActive: true }, select: { id: true } });
  return found ? { ok: true as const, id: found.id } : { ok: false as const };
}

async function merchantStore() {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 }) };
  const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true, name: true, status: true } });
  if (!store) return { error: NextResponse.json({ message: "لا يوجد متجر لهذا الحساب." }, { status: 403 }) };
  return { user, store };
}

function guard(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && !sameOrigin(origin, host)) return false;
  return true;
}

export async function GET() {
  const found = await merchantStore();
  if ("error" in found) return found.error;
  const products = await prisma.storefrontProduct.findMany({
    where: { storeId: found.store.id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      description: true,
      unit: true,
      price: true,
      imageUrl: true,
      isPublished: true,
      categoryId: true,
      category: { select: { id: true, name: true } },
      createdAt: true,
    },
  });
  return NextResponse.json({ products });
}

export async function POST(request: NextRequest) {
  const found = await merchantStore();
  if ("error" in found) return found.error;
  if (!guard(request)) return NextResponse.json({ message: "طلب غير صالح." }, { status: 403 });
  if (!rateLimit(`merchant-products:${found.user.id}`, { limit: 60, windowMs: 60 * 60 * 1000 }).allowed) {
    return NextResponse.json({ message: "محاولات كثيرة في وقت قصير." }, { status: 429 });
  }

  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "بيانات المنتج غير صحيحة. الاسم مطلوب والسعر أكبر من صفر." }, { status: 400 });

  // A suspended store cannot put anything new in front of a customer.
  if (parsed.data.isPublished && found.store.status === "SUSPENDED") {
    return NextResponse.json({ message: "المتجر موقوف الآن، فلا يمكن نشر منتج. تواصل مع إدارة المنصة." }, { status: 409 });
  }

  const category = await usableCategory(parsed.data.categoryId);
  if (!category.ok) return NextResponse.json({ message: "القسم غير موجود أو غير متاح." }, { status: 400 });

  const product = await prisma.storefrontProduct.create({
    data: {
      storeId: found.store.id,
      categoryId: category.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      unit: parsed.data.unit || "قطعة",
      price: parsed.data.price,
      imageUrl: parsed.data.imageUrl || null,
      isPublished: parsed.data.isPublished ?? false,
    },
    select: { id: true, name: true, price: true, isPublished: true, categoryId: true },
  });

  await recordAudit({
    actorId: found.user.id,
    action: "STOREFRONT_PRODUCT_CREATED",
    targetType: "STORE",
    targetId: found.store.id,
    details: { productId: product.id, name: product.name, price: product.price },
  });

  return NextResponse.json({ ok: true, product });
}
