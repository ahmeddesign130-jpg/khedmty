import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * The merchant's national ID, front and back, recorded against their own store.
 *
 * Both paths must sit under that store's own folder in the private verification
 * bucket, so one merchant cannot attach another's document, and a path from
 * anywhere else is refused rather than stored. They can be replaced until the
 * store is submitted; after that only the owner sees them.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, status: true },
  });
  if (!store) return NextResponse.json({ message: "لا يوجد متجر لهذا الحساب." }, { status: 404 });
  if (store.status === "ACTIVE") return NextResponse.json({ message: "المتجر مفعّل بالفعل." }, { status: 409 });

  const body = await request.json().catch(() => null);
  const front = String(body?.frontPath || "");
  const back = String(body?.backPath || "");
  const prefix = `store-${store.id}/`;
  if (!front.startsWith(`${prefix}identity-front/`) || !back.startsWith(`${prefix}identity-back/`)) {
    return NextResponse.json({ message: "مسار الصورة غير صحيح." }, { status: 400 });
  }

  await prisma.store.update({
    where: { id: store.id },
    data: { idFrontPath: front, idBackPath: back, idSubmittedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
