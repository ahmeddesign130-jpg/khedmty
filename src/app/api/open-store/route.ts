import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { failureResponse } from "@/lib/api-failure.mjs";

export const dynamic = "force-dynamic";

/**
 * Step one of the merchant journey: the account, and nothing else.
 *
 * The owner's order is account, then payment, then the store's details once the
 * transfer is approved. So this route creates a merchant account and stops
 * there: no store row, no name, no address, nothing about the shop.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return NextResponse.json({ message: "البيانات غير صحيحة." }, { status: 400 });

    const ownerName = String(body.ownerName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const termsAccepted = body?.termsAccepted === true;
    const termsVersion = String(body?.termsVersion || "").trim();

    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ message: "اكتب بريدًا إلكترونيًا صحيحًا." }, { status: 400 });
    if (phone && !/^01[0-9]{9}$/.test(phone)) return NextResponse.json({ message: "اكتب رقم موبايل مصري صحيح مثل 01012345678." }, { status: 400 });
    if (password.length < 8) return NextResponse.json({ message: "كلمة المرور ٨ أحرف على الأقل." }, { status: 400 });
    if (!termsAccepted || !termsVersion) {
      return NextResponse.json({ message: "لازم توافق على الشروط والأحكام قبل إنشاء الحساب." }, { status: 400 });
    }

    // An email that already has an account is not a dead end: if the password is
    // the account's own, this is a sign-in and the person continues into the same
    // step. If it is not, nothing is claimed and nothing is revealed beyond that.
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, status: true, passwordHash: true },
    });
    if (existing) {
      const ownsIt = existing.passwordHash ? await bcrypt.compare(password, existing.passwordHash) : false;
      if (!ownsIt) {
        // Not a dead end: the page offers Google as the other way to prove this
        // account is theirs. Nothing here says whether the email is registered
        // beyond what the person already typed.
        return NextResponse.json(
          {
            code: "EMAIL_TAKEN",
            message: "الإيميل ده عليه حساب بالفعل. كمّل بحساب جوجل بنفس الإيميل، أو اكتب كلمة المرور الصح.",
          },
          { status: 409 },
        );
      }
      if (existing.status !== "ACTIVE") {
        return NextResponse.json({ message: "الحساب ده مش مفعّل. كلّم إدارة تجاري." }, { status: 403 });
      }
      await createSession({ id: existing.id, role: existing.role, status: existing.status });
      return NextResponse.json({ ok: true, next: "/open-store/payment", signedIn: true });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: "MERCHANT",
        status: "ACTIVE",
        displayName: ownerName || email.split("@")[0],
        emailVerifiedAt: new Date(),
        termsAcceptedAt: new Date(),
        termsVersion,
      },
      select: { id: true, role: true, status: true },
    });

    await createSession({ id: user.id, role: user.role, status: user.status });
    return NextResponse.json({ ok: true, next: "/open-store/payment" });
  } catch (error) {
    console.error("OPEN_STORE_ERROR", error);

    // A known cause gets a known answer. The generic message is only for the
    // case we cannot name, never for one the database already told us.
    const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code?: unknown }).code) : "";
    if (code === "P2002") {
      return NextResponse.json(
        { message: "هذا البريد مسجّل بالفعل. سجّل الدخول بحسابك بدلًا من إنشاء حساب جديد، أو استخدم بريدًا آخر." },
        { status: 409 },
      );
    }
    if (error instanceof Error && /invalid input value for enum|relation .* does not exist|column .* does not exist/i.test(error.message)) {
      return NextResponse.json(
        { message: "إعداد المتاجر على المنصة لم يكتمل بعد، ولم يُنشأ أي حساب. أبلغ إدارة المنصة." },
        { status: 503 },
      );
    }
    return failureResponse(error, { label: "open-store", message: "تعذر إنشاء المتجر. حاول مرة أخرى." });
  }
}
