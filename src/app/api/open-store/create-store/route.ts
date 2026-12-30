import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { uniqueSlug } from "@/lib/merchant-onboarding";

export const dynamic = "force-dynamic";

const MONTH = 30 * 24 * 60 * 60 * 1000;

/**
 * The step after the owner approves the transfer: the store itself.
 *
 * Nothing about the store is collected before the money is settled, which is the
 * order the owner set. So this route is the only place a store is created for the
 * new flow: it needs an approved payment that has no store yet, it builds the
 * store from the details, and it starts the subscription the payment bought.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });

  const [existing, account] = await Promise.all([
    prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { email: true } }),
  ]);
  if (existing) return NextResponse.json({ message: "عندك متجر بالفعل." }, { status: 409 });

  const payment = await prisma.storePayment.findFirst({
    where: { userId: user.id, status: "APPROVED", storeId: null },
    orderBy: { reviewedAt: "desc" },
    select: { id: true, monthsGranted: true, planId: true, planName: true },
  });
  if (!payment) {
    return NextResponse.json({ message: "مفيش تحويل مقبول بعد. ادفع الاشتراك الأول، وبعد الموافقة تكمّل بيانات المتجر." }, { status: 409 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const whatsapp = typeof body?.whatsapp === "string" ? body.whatsapp.replace(/[\s-]/g, "").trim() : "";
  const address = typeof body?.address === "string" ? body.address.trim() : "";
  const city = typeof body?.city === "string" ? body.city.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 400) : "";
  const idFrontPath = typeof body?.idFrontPath === "string" ? body.idFrontPath : "";
  const idBackPath = typeof body?.idBackPath === "string" ? body.idBackPath : "";
  const logoUrl = typeof body?.logoUrl === "string" ? body.logoUrl : "";

  if (name.length < 2 || name.length > 60) return NextResponse.json({ message: "اسم المتجر لازم يكون بين حرفين و٦٠ حرفاً." }, { status: 400 });
  if (!/^01[0-9]{9}$/.test(whatsapp)) return NextResponse.json({ message: "رقم الواتساب لازم يكون ١١ رقماً يبدأ بـ 01." }, { status: 400 });
  if (address.length < 6 || address.length > 200) return NextResponse.json({ message: "اكتب عنوان المكان اللي بتبيع منه بالتفصيل." }, { status: 400 });
  if (!idFrontPath || !idBackPath) return NextResponse.json({ message: "ارفع صور البطاقة من الوش والضهر." }, { status: 400 });

  const slug = await uniqueSlug(name);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + payment.monthsGranted * MONTH);

  const store = await prisma.$transaction(async (tx) => {
    const created = await tx.store.create({
      data: {
        slug,
        name,
        description: description || null,
        phone: whatsapp,
        whatsapp,
        contactEmail: account?.email ?? null,
        address,
        city: city || null,
        status: "ACTIVE",
        ownerId: user.id,
        planId: payment.planId ?? null,
        subscriptionExpiresAt: expiresAt,
        activatedAt: now,
        idFrontPath,
        idBackPath,
        idSubmittedAt: now,
        logoUrl: logoUrl || null,
      },
      select: { id: true, slug: true },
    });
    await tx.storePayment.update({ where: { id: payment.id }, data: { storeId: created.id } });
    // A customer who opens a store is a merchant from here on. Without this the
    // account kept saying "Customer" on its own screens while owning a live
    // store, and the till refused it, because the till checks the account type.
    if (user.role === "CUSTOMER") {
      await tx.user.update({ where: { id: user.id }, data: { role: "MERCHANT" } });
    }
    return created;
  });

  await recordAudit({
    actorId: user.id,
    action: "STORE_CREATED_AFTER_PAYMENT",
    targetType: "STORE",
    targetId: store.id,
    details: { paymentId: payment.id, planName: payment.planName, subscriptionExpiresAt: expiresAt.toISOString() },
  });

  return NextResponse.json({ ok: true, slug: store.slug });
}
