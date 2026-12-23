import Link from "next/link";
import { Button, Card } from "@/components/ui/primitives";
import { MerchantHeader } from "@/components/merchant-header";

/**
 * What a merchant sees before his store exists.
 *
 * Sending him back to the signup form was wrong: he already has an account, so
 * the form greeted him with "create your first account". This says where he
 * actually is in the three steps and where to continue.
 */
export function MerchantNoStore({ name }: { name?: string | null }) {
  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 720, margin: "0 auto", padding: "var(--s-4) var(--s-4) 96px" }}>
        <MerchantHeader />
        <Card>
          <div style={{ padding: "var(--s-5)", display: "grid", gap: "var(--s-3)" }}>
            <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800 }}>
              {name ? `أهلًا ${name}` : "أهلًا بيك"}
            </h1>
            <p style={{ color: "var(--ink-muted)", lineHeight: 1.9 }}>
              حسابك جاهز، لكن المتجر لسه مش متفعّل. المتجر بيبدأ بعد دفع الاشتراك وموافقة الإدارة على التحويل.
            </p>
            <ol style={{ paddingInlineStart: 20, color: "var(--ink-muted)", lineHeight: 2 }}>
              <li>ادفع اشتراك المتجر وارفع صورة الإيصال.</li>
              <li>الإدارة تراجع التحويل.</li>
              <li>بعد الموافقة تكمّل بيانات متجرك ويظهر للعملاء.</li>
            </ol>
            <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
              <Button href="/open-store/payment">ادفع الاشتراك</Button>
              <Button href="/open-store/status" variant="secondary">حالة الطلب</Button>
            </div>
            <Link href="/account" className="gx-link">العودة لحسابي</Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
