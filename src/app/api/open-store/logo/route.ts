import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** The merchant's own logo, set right after the account exists. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const logoUrl = typeof body?.logoUrl === "string" ? body.logoUrl : "";
  if (!logoUrl) return NextResponse.json({ message: "لا يوجد ملف." }, { status: 400 });
  const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true } });
  if (!store) return NextResponse.json({ message: "لا يوجد متجر لهذا الحساب." }, { status: 404 });
  await prisma.store.update({ where: { id: store.id }, data: { logoUrl } });
  return NextResponse.json({ ok: true });
}
