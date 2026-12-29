import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * A person's own identity documents: national ID front and back, and a selfie.
 *
 * Every path must sit under this account's own folder in the private verification
 * bucket, so nobody can file someone else's document against their name. Submitting
 * clears any earlier verification: new papers are unchecked papers until an admin
 * looks at them again.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (user.role === "SUPER_ADMIN") return NextResponse.json({ message: "حساب المالك لا يحتاج رفع هوية." }, { status: 400 });

  const body = await request.json().catch(() => null);
  const front = String(body?.frontPath || "");
  const back = String(body?.backPath || "");
  const selfie = String(body?.selfiePath || "");
  const prefix = `user-${user.id}/person-`;
  if (!front.startsWith(`${prefix}front/`) || !back.startsWith(`${prefix}back/`) || !selfie.startsWith(`${prefix}selfie/`)) {
    return NextResponse.json({ message: "مسار الصورة غير صحيح." }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      idFrontPath: front,
      idBackPath: back,
      selfiePath: selfie,
      idSubmittedAt: new Date(),
      idVerifiedAt: null,
      idVerifiedById: null,
      idVerifyNote: null,
    },
  });
  return NextResponse.json({ ok: true });
}
