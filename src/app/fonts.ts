import localFont from "next/font/local";

/**
 * The interface typeface, served from this deployment.
 *
 * Self-hosted through next/font so the files are preloaded from our own origin,
 * the metrics are measured at build time (no layout shift when it swaps in), and
 * nothing waits on a third-party stylesheet before text can render.
 *
 * IBM Plex Sans Arabic carries both the Arabic and the Latin, so the two scripts
 * share one skeleton and one set of weights instead of being mixed from
 * different families.
 */
export const arabicSans = localFont({
  src: [
    { path: "./fonts/IBMPlexSansArabic-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-arabic",
  display: "swap",
  preload: true,
  fallback: ["Tahoma", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
