import Link from "next/link";

export const metadata = { title: "بدون اتصال · Offline", robots: { index: false, follow: false } };

/**
 * What an installed app shows when the connection is gone. It promises nothing
 * about prices or orders: only that the app is open and the person can try again.
 *
 * Both languages are in the page and CSS shows the one that matches the language
 * on the html element. The page is served from the service worker's cache, so it
 * cannot ask the server which language to use: whichever language the reader
 * picked, the cached copy has to carry it.
 */
export default function OfflinePage() {
  return (
    <main className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 560, margin: "0 auto", padding: "var(--s-5)" }}>
        <div className="gx-card" style={{ padding: "var(--s-5)", textAlign: "center" }}>
          <img src="/brand/mark.svg" alt="" width={48} height={48} style={{ margin: "0 auto" }} />
          <div className="offline-lang offline-lang-ar" dir="rtl">
            <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginTop: "var(--s-3)" }}>مفيش اتصال بالإنترنت</h1>
            <p style={{ color: "var(--ink-muted)", marginTop: "var(--s-2)" }}>
              تجاري مفتوح، بس الأسعار والطلبات محتاجة اتصال. جرّب تاني أول ما الشبكة ترجع.
            </p>
            <Link href="/" className="gx-btn gx-btn-primary" style={{ display: "inline-block", marginTop: "var(--s-4)" }}>
              حاول تاني
            </Link>
          </div>
          <div className="offline-lang offline-lang-en" dir="ltr">
            <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginTop: "var(--s-3)" }}>No internet connection</h1>
            <p style={{ color: "var(--ink-muted)", marginTop: "var(--s-2)" }}>
              Togarya is open, but prices and orders need a connection. Try again as soon as the network is back.
            </p>
            <Link href="/" className="gx-btn gx-btn-primary" style={{ display: "inline-block", marginTop: "var(--s-4)" }}>
              Try again
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
