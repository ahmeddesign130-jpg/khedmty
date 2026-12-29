import Link from "next/link";
import { cookies } from "next/headers";
import { TERMS_VERSION } from "@/lib/terms";
import { TERMS_BACK, TERMS_BLOCKS, TERMS_INTRO, TERMS_TITLE } from "@/lib/terms-content";

export const metadata = {
  title: "Terms and conditions | Togarya",
  description: "What Togarya collects, and what the merchant, the customer and the courier agree to.",
};

/**
 * The terms, in the language the reader chose.
 *
 * The Arabic is not a translation laid over the English by the browser: both texts
 * live side by side in the source, block for block, because these are the words
 * that get read against each other when there is a dispute. The page is rendered
 * in the chosen language on the server, so it is Arabic on the first paint and
 * Arabic to anything that reads it without running scripts.
 */
export default async function TermsPage() {
  const locale = (await cookies()).get("tg-locale")?.value === "ar" ? "ar" : "en";
  const t = (value: { en: string; ar: string }) => (locale === "ar" ? value.ar : value.en);

  return (
    <main dir={locale === "ar" ? "rtl" : "ltr"} className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 820, margin: "0 auto" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>{t(TERMS_TITLE)}</h1>
          <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", marginBottom: "var(--s-4)" }}>
            {locale === "ar" ? `الإصدار ${TERMS_VERSION}. ${t(TERMS_INTRO)}` : `Version ${TERMS_VERSION}. ${t(TERMS_INTRO)}`}
          </p>

          <section style={{ display: "grid", gap: "var(--s-3)" }}>
            {TERMS_BLOCKS.map((block) => (
              <div key={block.heading.en} style={{ display: "grid", gap: "var(--s-2)" }}>
                <h2 style={{ fontWeight: 800 }}>{t(block.heading)}</h2>
                {block.paragraphs.map((paragraph) => (
                  <p key={paragraph.en.slice(0, 40)}>{t(paragraph)}</p>
                ))}
              </div>
            ))}
          </section>

          <p style={{ marginTop: "var(--s-5)" }}>
            <Link href="/open-store" className="gx-link">{t(TERMS_BACK)}</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
