import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { sameOrigin } from "@/lib/request-guard.mjs";

export const dynamic = "force-dynamic";

/* A product's image is a public asset: a URL anyone may load, never a private
   asset id. Anything else is refused rather than stored and rendered later. */
const publicImage = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || /^https:\/\//i.test(value), "صورة المنتج يجب أن تكون رابطاً عاماً يبدأ بـ https.");

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(600).nullable().optional(),
  unit: z.string().trim().max(20).optional(),
  price: z.coerce.number().int().min(1).max(1_000_000).optional(),
  imageUrl: publicImage.nullable().optional(),
  isPublished: z.boolean().optional(),
});

/** The product must belong to the signed-in merchant's own store. */
async function owned(userId: string, productId: string) {
  const store = await prisma.store.findUnique({ where: { ownerId: userId }, select: { id: true } });
  if (!store) return null;
  const product = await prisma.storefrontProduct.findFirst({
    where: { id: productId, storeId: store.id },
    select: { id: true, storeId: true },
  });
  return product ? { product, store } : null;
}

function sameOriginOnly(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  return !origin || sameOrigin(origin, host);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!sameOriginOnly(request)) return NextResponse.json({ message: "طلب غير صالح." }, { status: 403 });

  const { id } = await params;
  const found = await owned(user.id, id);
  if (!found) return NextResponse.json({ message: "المنتج غير موجود في متجرك." }, { status: 404 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "بيانات غير صحيحة." }, { status: 400 });

  await prisma.storefrontProduct.update({ where: { id: found.product.id }, data: parsed.data });
  await recordAudit({
    actorId: user.id,
    action: "STOREFRONT_PRODUCT_UPDATED",
    targetType: "STORE",
    targetId: found.store.id,
    details: { productId: found.product.id, changes: parsed.data },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!sameOriginOnly(request)) return NextResponse.json({ message: "طلب غير صالح." }, { status: 403 });

  const { id } = await params;
  const found = await owned(user.id, id);
  if (!found) return NextResponse.json({ message: "المنتج غير موجود في متجرك." }, { status: 404 });

  await prisma.storefrontProduct.delete({ where: { id: found.product.id } });
  await recordAudit({
    actorId: user.id,
    action: "STOREFRONT_PRODUCT_DELETED",
    targetType: "STORE",
    targetId: found.store.id,
    details: { productId: found.product.id },
  });
  return NextResponse.json({ ok: true });
}
