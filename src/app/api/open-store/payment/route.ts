import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensurePlans } from "@/lib/merchant-onboarding";

export const dynamic = "force-dynamic";

/**
 * Step two: the plan and the transfer. Submitting the receipt moves the store to
 * PENDING_REVIEW, which is the queue the owner works from. It does not make the
 * store live, and the screen says so.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, status: true, name: true },
  });
  if (!store) return NextResponse.json({ message: "لا يوجد متجر لهذا الحساب." }, { status: 404 });
  if (store.status === "ACTIVE") return NextResponse.json({ message: "متجرك مفعّل بالفعل." }, { status: 409 });

  const body = await request.json().catch(() => null);
  const planId = typeof body?.planId === "string" ? body.planId : "";
  const receiptUrl = typeof body?.receiptUrl === "string" ? body.receiptUrl : "";
  const reference = typeof body?.reference === "string" ? body.reference.trim() : "";
  if (!planId) return NextResponse.json({ message: "اختر الخطة." }, { status: 400 });
  if (!receiptUrl) return NextResponse.json({ message: "ارفع صورة إيصال التحويل." }, { status: 400 });

  const plans = await ensurePlans();
  const plan = plans.find((entry) => entry.id === planId);
  if (!plan) return NextResponse.json({ message: "الخطة غير متاحة." }, { status: 400 });

  const existing = await prisma.storePayment.findFirst({
    where: { storeId: store.id, status: "PENDING" },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json({ message: "لديك إيصال بانتظار المراجعة بالفعل. سنراجعه قبل أي إيصال آخر." }, { status: 409 });
  }

  await prisma.$transaction([
    prisma.storePayment.create({
      data: {
        storeId: store.id,
        planId: plan.id,
        planName: plan.name,
        amount: plan.price,
        monthsGranted: plan.months,
        receiptUrl,
        reference: reference || null,
        status: "PENDING",
      },
    }),
    prisma.store.update({ where: { id: store.id }, data: { status: "PENDING_REVIEW", planId: plan.id } }),
  ]);

  return NextResponse.json({ ok: true });
}
