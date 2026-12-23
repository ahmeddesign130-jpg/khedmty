import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { uniqueSlug } from "@/lib/merchant-onboarding";
import { failureResponse } from "@/lib/api-failure.mjs";

export const dynamic = "force-dynamic";

/**
 * Step one of the merchant journey: the store's details, and with them the
 * account. Nothing is created until the details are given, which is the order
 * the owner asked for. The store starts PENDING_PAYMENT: it exists, it is not
 * live, and no customer can see it.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) return NextResponse.json({ message: "البيانات غير صحيحة." }, { status: 400 });

    const name = String(body.name || "").trim();
    const ownerName = String(body.ownerName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const address = String(body.address || "").trim();
    const city = String(body.city || "").trim();
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();
    const termsAccepted = body?.termsAccepted === true;
    const termsVersion = String(body?.termsVersion || "").trim();

    if (name.length < 2) return NextResponse.json({ message: "اكتب اسم المتجر." }, { status: 400 });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ message: "اكتب بريدًا إلكترونيًا صحيحًا." }, { status: 400 });
    if (!/^01[0-9]{9}$/.test(phone)) return NextResponse.json({ message: "اكتب رقم موبايل مصري صحيح مثل 01012345678." }, { status: 400 });
    if (password.length < 8) return NextResponse.json({ message: "كلمة المرور ٨ أحرف على الأقل." }, { status: 400 });
    if (!address) return NextResponse.json({ message: "اكتب عنوان المتجر." }, { status: 400 });
    if (!termsAccepted || !termsVersion) {
      return NextResponse.json({ message: "لازم توافق على الشروط والأحكام قبل إنشاء المتجر." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return NextResponse.json({ message: "هذا البريد مسجّل بالفعل. سجّل الدخول بدلًا من إنشاء حساب جديد." }, { status: 409 });

    const slug = await uniqueSlug(name);
    const passwordHash = await bcrypt.hash(password, 12);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: "MERCHANT",
          status: "ACTIVE",
          displayName: ownerName || name,
          emailVerifiedAt: new Date(),
          termsAcceptedAt: new Date(),
          termsVersion,
        },
        select: { id: true, role: true, status: true },
      });
      const store = await tx.store.create({
        data: {
          slug,
          name,
          description: description || null,
          phone,
          contactEmail: email,
          address,
          city: city || null,
          status: "PENDING_PAYMENT",
          ownerId: user.id,
        },
        select: { id: true, slug: true },
      });
      return { user, store, category };
    });

    await createSession({ id: created.user.id, role: created.user.role, status: created.user.status });
    return NextResponse.json({ ok: true, slug: created.store.slug });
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
