import Link from "next/link";
import { TERMS_VERSION } from "@/lib/terms";

export const metadata = {
  title: "Terms and conditions | Togarya",
  description: "What Togarya collects, and what the merchant, the customer and the courier agree to.",
};

/**
 * The terms, in plain Arabic rather than legal boilerplate.
 *
 * They are written to be read by the person signing up, and they say the
 * uncomfortable parts out loud: an ID document can be shown to a complainant if
 * the owner upholds a complaint, and that decision cannot be taken back.
 */
export default function TermsPage() {
  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 820, margin: "0 auto" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>Terms and conditions</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginBottom: "var(--s-4)" }}>
            Version {TERMS_VERSION}. Written in plain language, so you know exactly what happens to your data.
          </p>

          <section style={{ display: "grid", gap: "var(--s-3)" }}>
            <h2 style={{ fontWeight: 800 }}>1. What we collect</h2>
            <p>
              From the merchant: the store name, the activity, the address, the mobile number, the email, the logo, and the two photos of the ID card (front and back).
              From the customer and the courier: the name, the mobile number, the email, and the order and complaint details.
            </p>

            <h2 style={{ fontWeight: 800 }}>2. The merchant ID card</h2>
            <p>
              The ID photo is uploaded for review only. It does not appear on the store page, or to customers, or on any public page.
              Only the platform owner sees it, and every time someone opens it the log records who opened it and when.
            </p>

            <h2 style={{ fontWeight: 800 }}>3. When the ID card may be shown to someone else</h2>
            <p>
              If someone complains that the merchant defrauded them, the team reads the complaint and the evidence. If the team upholds the complaint,
              it may decide to show the ID photos to the complainant inside the site only. That decision is not automatic, it needs explicit approval,
              and it is recorded: who approved, when, which complaint and which photos. The complainant views them inside the site and the open time is recorded,
              and never gets a public download link. The decision cannot be undone once someone has seen the photos, and we treat it that way.
            </p>

            <h2 style={{ fontWeight: 800 }}>4. What the merchant agrees to</h2>
            <p>
              That the details are correct, that the merchant is responsible for the store, its products and the prices advertised, that the subscription is paid by transfer
              and reviewed by hand, and that the store does not appear to customers before the receipt is approved.
            </p>

            <h2 style={{ fontWeight: 800 }}>5. What the customer and the courier agree to</h2>
            <p>
              That a complaint must be real and supported by evidence, that a false complaint can close the account, that their details are used
              only to make contact and settle the complaint, and that the official store details are not an entitlement: the team decides.
            </p>

            <h2 style={{ fontWeight: 800 }}>6. Retention and deletion</h2>
            <p>
              If the account or the store is deleted, the ID photos go with them. The log stays because it is a record, and it records actions,
              not your personal details.
            </p>

            <h2 style={{ fontWeight: 800 }}>7. A note</h2>
            <p>
              This page is written in plain language and has not been reviewed by a lawyer. Before a merchant starts trading for real, someone legal needs to review it.
            </p>
          </section>

          <p style={{ marginTop: "var(--s-5)" }}><Link href="/open-store" className="gx-link">Back to store sign-up</Link></p>
        </div>
      </div>
    </main>
  );
}
