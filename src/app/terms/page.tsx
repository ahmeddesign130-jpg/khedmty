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
    <main dir="ltr" className="gx-shell gx-market">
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
              From the merchant and everyone who works in the store — managers and cashiers, not only the owner: the name, the mobile number, the email,
              the national ID photos (front and back), a selfie, and for the store itself the store name, the activity, the address, the logo and the
              governorates it delivers to.
            </p>
            <p>
              From the customer: the name, the mobile number, the email, the delivery address, and the order details.
            </p>
            <p>
              From the مندوب who carries orders inside a governorate, and the دليفري who hands the order to the customer: the name, the mobile number,
              the national ID photos (front and back), a selfie, and the payout method and number they choose to be paid on. No PIN, no one-time code,
              no password and no card number is ever asked for or stored.
            </p>

            <h2 style={{ fontWeight: 800 }}>2. The identity documents</h2>
            <p>
              The ID photos and the selfie are uploaded for review only. They do not appear on the store page, or to customers, or on any public page.
              Only the platform owner sees them, and every time one is opened the log records who opened it and when.
            </p>
            <p>
              The selfie is checked by a person, not by a machine: an admin opens it beside the ID photo and records that he compared the two faces.
              That catches a borrowed name and a stolen document. It does not prove a document is genuine, and we do not claim it does.
            </p>

            <h2 style={{ fontWeight: 800 }}>3. When these documents may be shown to someone else</h2>
            <p>
              If someone complains that a merchant, a member of store staff, a مندوب or a دليفري defrauded them, the team reads the complaint and the
              evidence. If the team upholds the complaint, it may decide to show the ID photos to the complainant inside the site only. That decision is
              not automatic, it needs explicit approval, and it is recorded: who approved, when, which complaint and which photos. The complainant views
              them inside the site and the open time is recorded, and never gets a public download link. The decision cannot be undone once someone has
              seen the photos, and we treat it that way.
            </p>
            <p>
              Showing the photos and banning the account are two separate decisions on the same complaint. One does not imply the other.
            </p>

            <h2 style={{ fontWeight: 800 }}>4. What the merchant agrees to</h2>
            <p>
              That the details are correct, that everyone he adds to the store will submit their own identity documents before working, that the merchant is
              responsible for the store, its products and the prices advertised, that the subscription is paid by transfer and reviewed by hand, and that
              the store does not appear to customers before the receipt is approved.
            </p>

            <h2 style={{ fontWeight: 800 }}>5. What the customer, the مندوب and the دليفري agree to</h2>
            <p>
              That a complaint must be real and supported by evidence, that a false complaint can close the account, that their details are used only to make
              contact, carry the order and settle the complaint, and that the official store details are not an entitlement: the team decides.
            </p>

            <h2 style={{ fontWeight: 800 }}>6. Delivery and money records</h2>
            <p>
              Every order records who collected the money, how much, who it is owed to and when it was settled, with the name of the person who recorded it
              and the time. This exists so that a disagreement between the customer, the store, the مندوب and the دليفري can be settled from the record
              rather than from memory. The delivery price is quoted by the store for that order, and the platform does not hold the money in a cash sale.
            </p>

            <h2 style={{ fontWeight: 800 }}>7. Retention and deletion</h2>
            <p>
              If the account or the store is deleted, the ID photos and the selfie go with them, unless a complaint or a ban is open: then they stay until
              that is closed, because they are the evidence it rests on. The log stays because it is a record, and it records actions, not your personal
              details.
            </p>

            <h2 style={{ fontWeight: 800 }}>8. A note</h2>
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
