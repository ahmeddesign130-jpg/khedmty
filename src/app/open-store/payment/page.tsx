import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ensurePlans, transferDestination } from "@/lib/merchant-onboarding";
import { formatDateTime, formatMoney } from "@/lib/pos-time.mjs";
import { Icon } from "@/components/ui/icon";
import { Alert } from "@/components/ui/primitives";
import PaymentStep from "./PaymentStep";
import "./payment.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "دفع اشتراك المتجر | تجاري", robots: { index: false, follow: false } };

/**
 * The merchant's payment screen: the plan, the transfer, the receipt.
 *
 * It is the second of three steps and it never promises the store is live. What
 * the screen shows depends on where the store actually is in the queue: unpaid,
 * receipt under review, or a receipt that came back with a reason. Each state
 * comes from the rows, not from a guess about what the merchant meant to do.
 */
export default async function StorePaymentPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/open-store/payment");

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, slug: true, status: true, subscriptionExpiresAt: true, whatsapp: true, address: true },
  });
  if (store?.status === "ACTIVE") redirect("/open-store/status");

  const [plans, destination, payments] = await Promise.all([
    ensurePlans(),
    transferDestination(),
    prisma.storePayment.findMany({
      where: { OR: [{ userId: user.id }, ...(store ? [{ storeId: store.id }] : [])] },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        planName: true,
        amount: true,
        monthsGranted: true,
        status: true,
        reference: true,
        receiptUrl: true,
        reviewNote: true,
        reviewedAt: true,
        createdAt: true,
      },
    }),
  ]);

  // Paid and approved, but no store yet: that is the details step, not this one.
  if (!store && payments.some((payment) => payment.status === "APPROVED")) {
    redirect("/open-store/details");
  }

  const pending = payments.find((payment) => payment.status === "PENDING") ?? null;
  const rejected = payments.find((payment) => payment.status === "REJECTED") ?? null;
  const approved = payments.find((payment) => payment.status === "APPROVED") ?? null;

  const storeState: { title: string; body: string; tone: "ok" | "warn" | "error" } | null = !store
    ? null
    : store.status === "SUSPENDED"
      ? {
          title: "متجرك موقوف الآن",
          body: "الإيقاف من إدارة تجاري، ودفع الاشتراك لا يرفعه من تلقاء نفسه. كلّم الإدارة قبل ما تحوّل، عشان ما تدفعش مرتين على نفس المشكلة.",
          tone: "error",
        }
      : store.status === "EXPIRED"
        ? {
            title: "اشتراكك منتهي",
            body: "متجرك مش ظاهر للعملاء. جدّد الاشتراك وارفع الإيصال، وأول ما نراجعه يرجع المتجر للظهور.",
            tone: "warn",
          }
        : null;

  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main pay-wrap">
        <header className="pay-top gx-page-bar">
          <Link href="/open-store" className="merchant-brand" aria-label="تجاري للتجار">
            <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={30} height={30} />
            <span>تجاري للتجار</span>
          </Link>
          <ol className="pay-steps">
            <li className="pay-step" data-state="done">
              <span className="pay-step-dot" aria-hidden="true">✓</span>
              بيانات المتجر
            </li>
            <li className="pay-step" data-state="current">
              <span className="pay-step-dot" aria-hidden="true">٢</span>
              الدفع
            </li>
            <li className="pay-step">
              <span className="pay-step-dot" aria-hidden="true">٣</span>
              المراجعة
            </li>
          </ol>
        </header>

        <section className="gx-card pay-hero">
          <span className="pay-kicker">الخطوة ٢ من ٣ · دفع اشتراك المتجر</span>
          <h1>اشتراك {store?.name ?? "متجرك"}</h1>
          <p>
            اختار الخطة، حوّل المبلغ على المحفظة، وارفع صورة الإيصال. الإدارة تراجع التحويل وتفعّل المتجر،
            وده اللي بيخلّي المتجر يظهر للعملاء.
          </p>
          <ul className="pay-facts">
            <li className="pay-fact"><Icon name="wallet" size={16} /> تحويل على {destination.label}</li>
            <li className="pay-fact"><Icon name="receipt" size={16} /> مراجعة بشرية للإيصال</li>
            <li className="pay-fact"><Icon name="store" size={16} /> المتجر يظهر بعد الموافقة فقط</li>
          </ul>
        </section>

        {storeState ? (
          <Alert tone={storeState.tone}>
            <strong>{storeState.title}.</strong> {storeState.body}
          </Alert>
        ) : null}

        {pending ? (
          <section className="gx-card pay-state" aria-labelledby="pay-state-title">
            <div className="pay-state-head">
              <span className="gx-chip gx-chip-warn">بانتظار المراجعة</span>
              <h2 id="pay-state-title">إيصالك وصل، ودورك في الطابور</h2>
            </div>
            <p style={{ margin: 0, color: "var(--ink-muted)" }}>
              مش محتاج تعمل حاجة تانية. بنراجع التحويل وبنفعّل المتجر، ولو في مشكلة في الإيصال بنكتبلك السبب هنا.
            </p>
            <ol className="pay-track">
              <li data-state="done"><Icon name="check" size={16} /> اخترت الخطة</li>
              <li data-state="done"><Icon name="check" size={16} /> حوّلت ورفعت الإيصال</li>
              <li data-state="current"><Icon name="receipt" size={16} /> مراجعة الإدارة</li>
              <li>تفعيل المتجر</li>
            </ol>
            <div className="pay-state-grid">
              <div className="pay-state-cell">
                <span>الخطة</span>
                <strong>{pending.planName} · {pending.monthsGranted === 12 ? "١٢ شهر" : `${pending.monthsGranted} شهر`}</strong>
              </div>
              <div className="pay-state-cell">
                <span>المبلغ</span>
                <strong>{formatMoney(pending.amount)}</strong>
              </div>
              <div className="pay-state-cell">
                <span>رقم العملية</span>
                <strong>{pending.reference || "لم تكتبه"}</strong>
              </div>
              <div className="pay-state-cell">
                <span>وقت الإرسال</span>
                <strong>{formatDateTime(pending.createdAt)}</strong>
              </div>
            </div>
            <div>
              <Link href="/open-store/status" className="gx-btn gx-btn-secondary">
                متابعة الحالة
              </Link>
            </div>
          </section>
        ) : (
          <>
            {rejected ? (
              <Alert tone="error">
                <strong>الإيصال الأخير اترفض.</strong> {rejected.reviewNote || "من غير سبب مكتوب."}{" "}
                ارفع إيصال التحويل الصح من تاني، ومتغيرش المبلغ.
              </Alert>
            ) : null}
            {approved ? (
              <Alert tone="warn">
                عندك دفعة مقبولة بالفعل ({approved.planName} · {formatMoney(approved.amount)}). لو المتجر لسه مش ظاهر، كلّم الإدارة
                قبل ما تحوّل تاني.
              </Alert>
            ) : null}
            <PaymentStep plans={plans} destination={destination} storeName={store?.name ?? "متجرك"} />
          </>
        )}
      </div>
    </main>
  );
}
