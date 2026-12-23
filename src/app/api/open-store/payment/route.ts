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
  if (store?.status === "ACTIVE") return NextResponse.json({ message: "متجرك مفعّل بالفعل." }, { status: 409 });

  const body = await request.json().catch(() => null);
  const planId = typeof body?.planId === "string" ? body.planId : "";
  const receiptUrl = typeof body?.receiptUrl === "string" ? body.receiptUrl : "";
  const reference = typeof body?.reference === "string" ? body.reference.trim() : "";
  const transferFrom = typeof body?.transferFrom === "string" ? body.transferFrom.replace(/[\s-]/g, "").trim() : "";
  const transferDateRaw = typeof body?.transferDate === "string" ? body.transferDate.trim() : "";
  // The day the money left, as the merchant saw it. A future date or an
  // unreadable one is refused rather than stored as a guess.
  let transferDate: Date | null = null;
  if (transferDateRaw) {
    const parsed = new Date(`${transferDateRaw}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json({ message: "تاريخ التحويل غير مفهوم." }, { status: 400 });
    }
    if (parsed.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
      return NextResponse.json({ message: "تاريخ التحويل في المستقبل. اكتب يوم ما حوّلت." }, { status: 400 });
    }
    transferDate = parsed;
  }
  if (transferFrom && !/^01[0-9]{9}$/.test(transferFrom)) {
    return NextResponse.json({ message: "رقم المحفظة اللي حوّلت منه لازم يكون ١١ رقماً يبدأ بـ 01." }, { status: 400 });
  }
  if (!planId) return NextResponse.json({ message: "اختر الخطة." }, { status: 400 });
  if (!receiptUrl) return NextResponse.json({ message: "ارفع صورة إيصال التحويل." }, { status: 400 });

  const plans = await ensurePlans();
  const plan = plans.find((entry) => entry.id === planId);
  if (!plan) return NextResponse.json({ message: "الخطة غير متاحة." }, { status: 400 });

  const existing = await prisma.storePayment.findFirst({
    where: {
      status: "PENDING",
      OR: [{ userId: user.id }, ...(store ? [{ storeId: store.id }] : [])],
    },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json({ message: "لديك إيصال بانتظار المراجعة بالفعل. سنراجعه قبل أي إيصال آخر." }, { status: 409 });
  }

  const paid = await prisma.storePayment.findFirst({
    where: { status: "APPROVED", userId: user.id, storeId: null },
    select: { id: true },
  });
  if (paid) {
    return NextResponse.json({ message: "تمت الموافقة على تحويلك بالفعل. كمّل بيانات متجرك." }, { status: 409 });
  }

  await prisma.$transaction([
    prisma.storePayment.create({
      data: {
        storeId: store?.id ?? null,
        userId: user.id,
        planId: plan.id,
        planName: plan.name,
        amount: plan.price,
        monthsGranted: plan.months,
        receiptUrl,
        reference: reference || null,
        transferFrom: transferFrom || null,
        transferDate,
        status: "PENDING",
      },
    }),
    // A store that already exists (the older flow) moves into the review queue; a
    // request made before the store exists has no status to move.
    ...(store ? [prisma.store.update({ where: { id: store.id }, data: { status: "PENDING_REVIEW", planId: plan.id } })] : []),
  ]);

  return NextResponse.json({ ok: true });
}
