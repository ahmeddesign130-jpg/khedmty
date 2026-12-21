import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { productUrl } from "@/config/product.mjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const checks = [
  { key: "content-security-policy", title: "سياسة أمان المحتوى (CSP)", severity: "high" as const, fix: "أضف Content-Security-Policy مناسبة مع اختبارها تدريجيًا قبل فرضها." },
  { key: "strict-transport-security", title: "فرض HTTPS (HSTS)", severity: "medium" as const, fix: "أضف Strict-Transport-Security بعد التأكد من أن جميع الصفحات تعمل عبر HTTPS." },
  { key: "x-content-type-options", title: "منع تخمين نوع المحتوى", severity: "low" as const, fix: "اضبط X-Content-Type-Options على nosniff." },
  { key: "referrer-policy", title: "سياسة بيانات الإحالة", severity: "low" as const, fix: "اضبط Referrer-Policy على strict-origin-when-cross-origin أو سياسة أشد حسب الحاجة." },
  { key: "permissions-policy", title: "تقييد واجهات المتصفح", severity: "low" as const, fix: "حدد Permissions-Policy للكاميرا والميكروفون والموقع الجغرافي حسب وظائف المنصة." },
];

const rateLimits = new Map<string, { count: number; start: number }>();

export async function POST(request: NextRequest) {
  const TARGET = new URL(productUrl("/"), request.nextUrl.origin).toString();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يلزم تسجيل الدخول." }, { status: 401 });
  if (user.role !== "SUPER_ADMIN" || user.status !== "ACTIVE") return NextResponse.json({ message: "هذه الأداة متاحة للإدارة العليا فقط." }, { status: 403 });

  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return NextResponse.json({ message: "مصدر الطلب غير مسموح." }, { status: 403 });
    } catch {
      return NextResponse.json({ message: "مصدر الطلب غير صالح." }, { status: 403 });
    }
  }

  const now = Date.now();
  const key = user.id;
  const limit = rateLimits.get(key);
  if (limit && now - limit.start < 60_000 && limit.count >= 3) {
    return NextResponse.json({ message: "تم الوصول إلى حد الفحوصات المؤقت. حاول بعد دقيقة." }, { status: 429 });
  }
  if (!limit || now - limit.start >= 60_000) rateLimits.set(key, { count: 1, start: now });
  else limit.count += 1;

  try {
    const response = await fetch(TARGET, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: { "User-Agent": "Togarya-Authorized-Security-Review/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    const findings = checks.map((check) => {
      const value = response.headers.get(check.key);
      return value
        ? { id: check.key, title: check.title, severity: "info" as const, detail: `الرأس موجود: ${value.slice(0, 240)}`, fix: "راجع القيمة دوريًا وتأكد من توافقها مع احتياجات الموقع." }
        : { id: check.key, title: check.title, severity: check.severity, detail: "لم يظهر هذا الرأس في استجابة الصفحة الرئيسية.", fix: check.fix };
    });
    const frameProtection = response.headers.get("content-security-policy")?.includes("frame-ancestors") || response.headers.has("x-frame-options");
    findings.push(frameProtection
      ? { id: "frame-protection", title: "الحماية من تضمين الصفحة", severity: "info" as const, detail: "تم العثور على إعداد يحد من تضمين الصفحة داخل إطارات خارجية.", fix: "تأكد من أن الإعداد يسمح فقط بالاستخدامات المقصودة." }
      : { id: "frame-protection", title: "الحماية من تضمين الصفحة", severity: "medium" as const, detail: "لم يظهر CSP frame-ancestors أو X-Frame-Options.", fix: "أضف frame-ancestors في CSP أو X-Frame-Options لتقليل مخاطر clickjacking." });
    return NextResponse.json({
      target: TARGET,
      checkedAt: new Date().toISOString(),
      status: `استجاب الموقع برمز HTTP ${response.status}. هذا فحص سلبي للرؤوس فقط وليس اختبار اختراق شاملًا.`,
      findings,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[admin-security-scan] failed", error);
    return NextResponse.json({ message: "تعذر الوصول إلى نطاق تجاري لإكمال الفحص. حاول لاحقًا." }, { status: 502 });
  }
}
