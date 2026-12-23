import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatMoney } from "@/lib/pos-time.mjs";
import { Icon } from "@/components/ui/icon";
import StoreForm from "./StoreForm";
import "../payment/payment.css";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "بيانات المتجر | تجاري", robots: { index: false, follow: false } };

/**
 * The step after the transfer is approved: the store itself.
 *
 * This is the only place a store's name, WhatsApp number and address are asked
 * for, and it is only reachable with an approved payment behind it. When the
 * form is sent, the store is created and switched on with the subscription the
 * payment bought.
 */
export default async function StoreDetailsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/open-store/details");

  const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true } });
  if (store) redirect("/open-store/status");

  const payment = await prisma.storePayment.findFirst({
    where: { userId: user.id, status: "APPROVED", storeId: null },
    orderBy: { reviewedAt: "desc" },
    select: { planName: true, amount: true, monthsGranted: true, reviewedAt: true },
  });
  if (!payment) redirect("/open-store/payment");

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
            <li className="pay-step" data-state="done"><span className="pay-step-dot" aria-hidden="true">✓</span> الحساب</li>
            <li className="pay-step" data-state="done"><span className="pay-step-dot" aria-hidden="true">✓</span> الدفع</li>
            <li className="pay-step" data-state="current"><span className="pay-step-dot" aria-hidden="true">٣</span> بيانات المتجر</li>
          </ol>
        </header>

        <section className="gx-card pay-hero">
          <span className="pay-kicker">تمت الموافقة على تحويلك · باقي بيانات المتجر</span>
          <h1>افتح متجرك</h1>
          <p>
            التحويل اتقبل ({payment.planName} · {formatMoney(payment.amount)} · {payment.monthsGranted === 12 ? "١٢ شهر" : `${payment.monthsGranted} شهر`}).
            كمّل البيانات دي، والمتجر يفتح للعملاء على طول.
          </p>
          <ul className="pay-facts">
            <li className="pay-fact"><Icon name="store" size={16} /> الاسم اللي العملاء هيشوفوه</li>
            <li className="pay-fact"><Icon name="phone" size={16} /> رقم واتساب للتواصل</li>
            <li className="pay-fact"><Icon name="receipt" size={16} /> عنوان المكان اللي بتبيع منه</li>
          </ul>
        </section>

        <StoreForm />
      </div>
    </main>
  );
}
