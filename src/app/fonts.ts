import localFont from "next/font/local";

/**
 * The interface typefaces, served from this deployment.
 *
 * Self-hosted through next/font so the files come from our own origin, the
 * metrics are measured at build time (no layout shift when they swap in), and
 * nothing waits on a third-party stylesheet before text can render.
 *
 * Alexandria is the face the interface was designed around, so it is bundled
 * here and exposed as --font-arabic. IBM Plex Sans Arabic is bundled beside it
 * as the fallback that carries both Arabic and Latin, so nothing ever drops to
 * a system face mid-sentence.
 */
export const interfaceFont = localFont({
  src: [{ path: "./fonts/Alexandria-Variable.ttf", weight: "100 900", style: "normal" }],
  variable: "--font-arabic",
  display: "swap",
  preload: true,
  fallback: ["Tahoma", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const arabicSans = localFont({
  src: [
    { path: "./fonts/IBMPlexSansArabic-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/IBMPlexSansArabic-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-plex",
  display: "swap",
  preload: false,
  fallback: ["Tahoma", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});
