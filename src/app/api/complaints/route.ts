import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit.mjs";

export const dynamic = "force-dynamic";

/**
 * Filing a complaint against a store.
 *
 * Open to any signed-in person who is not that store's owner: a customer, or a
 * courier. Filing it releases nothing. The photos of the merchant's ID become
 * visible only if the owner reads the complaint and decides to release them, and
 * that decision is a separate, recorded act.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!rateLimit(`complaint:${user.id}`, { limit: 5, windowMs: 60 * 60 * 1000 }).allowed) {
    return NextResponse.json({ message: "عدد كبير من الشكاوى في وقت قصير. جرّب لاحقًا." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const storeId = String(body?.storeId || "");
  const subject = String(body?.subject || "").trim();
  const text = String(body?.body || "").trim();
  const evidencePath = String(body?.evidencePath || "");

  if (!storeId) return NextResponse.json({ message: "المتجر غير محدد." }, { status: 400 });
  if (subject.length < 4) return NextResponse.json({ message: "اكتب عنوانًا للشكوى." }, { status: 400 });
  if (text.length < 20) return NextResponse.json({ message: "اكتب تفاصيل الشكوى." }, { status: 400 });

  const store = await prisma.store.findUnique({ where: { id: storeId }, select: { id: true, ownerId: true, status: true } });
  if (!store) return NextResponse.json({ message: "المتجر غير موجود." }, { status: 404 });
  if (store.ownerId === user.id) return NextResponse.json({ message: "لا يمكنك تقديم شكوى ضد متجرك." }, { status: 400 });

  const complaint = await prisma.complaint.create({
    data: {
      storeId: store.id,
      complainantId: user.id,
      subject,
      body: text,
      evidencePath: evidencePath || null,
      status: "OPEN",
    },
    select: { id: true },
  });

  await recordAudit({
    actorId: user.id,
    action: "COMPLAINT_FILED",
    targetType: "STORE",
    targetId: store.id,
    details: { complaintId: complaint.id },
  });

  return NextResponse.json({ ok: true, id: complaint.id });
}
