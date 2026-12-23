import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * The three facts a merchant fixes while paying: the store's name, the WhatsApp
 * number customers will see, and the address the shop sells from.
 *
 * It edits the store that belongs to the signed-in owner and nothing else. The
 * login account is not editable here: an email or a password is changed through
 * the account's own screens, not from a payment form.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, whatsapp: true, address: true },
  });
  if (!store) return NextResponse.json({ message: "لا يوجد متجر لهذا الحساب." }, { status: 404 });

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const whatsapp = typeof body?.whatsapp === "string" ? body.whatsapp.replace(/[\s-]/g, "").trim() : "";
  const address = typeof body?.address === "string" ? body.address.trim() : "";

  if (name.length < 2 || name.length > 60) {
    return NextResponse.json({ message: "اسم المتجر لازم يكون بين حرفين و٦٠ حرفاً." }, { status: 400 });
  }
  if (whatsapp && !/^01[0-9]{9}$/.test(whatsapp)) {
    return NextResponse.json({ message: "رقم الواتساب لازم يكون ١١ رقماً يبدأ بـ 01." }, { status: 400 });
  }
  if (address.length < 6 || address.length > 200) {
    return NextResponse.json({ message: "اكتب العنوان بالتفصيل: الشارع والمنطقة." }, { status: 400 });
  }

  await prisma.store.update({
    where: { id: store.id },
    data: { name, whatsapp: whatsapp || null, address },
  });
  await recordAudit({
    actorId: user.id,
    action: "STORE_DETAILS_UPDATED",
    targetType: "STORE",
    targetId: store.id,
    details: { name, whatsapp: whatsapp || null, address, from: "payment screen" },
  });

  return NextResponse.json({ ok: true });
}
