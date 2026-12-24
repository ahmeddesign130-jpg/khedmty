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
              {name ? `Welcome, ${name}` : "Welcome"}
            </h1>
            <p style={{ color: "var(--ink-muted)", lineHeight: 1.9 }}>
              Your account is ready, but the store is not active yet. It starts once the subscription is paid and the team approves the transfer.
            </p>
            <ol style={{ paddingInlineStart: 20, color: "var(--ink-muted)", lineHeight: 2 }}>
              <li>Pay the store subscription and upload the receipt photo.</li>
              <li>The team reviews the transfer.</li>
              <li>After approval you complete your store details and it appears to customers.</li>
            </ol>
            <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
              <Button href="/open-store/payment">Pay the subscription</Button>
              <Button href="/open-store/status" variant="secondary">Request status</Button>
            </div>
            <Link href="/account" className="gx-link">Back to my account</Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
