import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import "./site-preferences.css";
import "./wasetpay-redesign.css";
import "./ui-system.css";
import "./design/tokens.css";
import "./design/components.css";
import { SideNavigation } from "@/components/side-navigation";
import { PreferenceInitializer } from "@/components/preference-initializer";
import { SiteSoundEffects } from "@/components/site-sound-effects";
import { getCurrentUser } from "@/lib/auth";
import { PRODUCT, productBaseUrl, productUrl } from "@/config/product.mjs";

// The mark and its sizes come from the config, next to the name.
const logoUrl = productUrl(PRODUCT.logo.icon512);


const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: `${PRODUCT.nameAr} ${PRODUCT.line}`,
      alternateName: `${PRODUCT.name} ${PRODUCT.line}`,
      url: productUrl("/"),
    },
    {
      "@type": "Organization",
      name: PRODUCT.nameAr,
      alternateName: PRODUCT.name,
      url: productUrl("/"),
      logo: {
        "@type": "ImageObject",
        url: logoUrl,
        width: 1200,
        height: 630,
      },
    },
  ],
};

export const metadata: Metadata = {
  title: `${PRODUCT.nameAr} | نظام نقاط البيع`,
  description: "نظام نقاط بيع لإدارة الكاشير والفواتير والمنتجات والمخزون والمشتريات وتقارير المتجر.",
  applicationName: `${PRODUCT.name} ${PRODUCT.line}`,
  ...(productBaseUrl() ? { metadataBase: new URL(productBaseUrl()) } : {}),
  icons: {
    icon: [
      { url: PRODUCT.logo.icon32, sizes: "32x32", type: "image/png" },
      { url: PRODUCT.logo.icon192, sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: PRODUCT.logo.icon180, sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: `${PRODUCT.nameAr} | إدارة متجرك بسهولة`,
    description: "كاشير ومخزون وفواتير ومشتريات وتقارير في نظام نقاط بيع واحد.",
    siteName: `${PRODUCT.nameAr} | ${PRODUCT.lineAr}`,
    locale: "ar_EG",
    type: "website",
    images: [
      {
        url: logoUrl,
        width: 512,
        height: 512,
        alt: `شعار ${PRODUCT.nameAr}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${PRODUCT.nameAr} | نظام نقاط البيع`,
    description: "إدارة المتاجر ونقاط البيع والمخزون.",
    images: [logoUrl],
  },
  verification: {
    google: "LPy-dJ2XxdckSFFYYK8846JzoE4gC0YVuKUWZ3zeb3g",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F5132",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const activeRole = user?.status === "ACTIVE" ? user.role : null;
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
      </head>
      <body className={activeRole ? "has-side-navigation" : undefined}>
        <PreferenceInitializer userId={user?.id ?? "guest"} />
        <SiteSoundEffects />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <Link href="/" aria-label={`${PRODUCT.nameAr} - الصفحة الرئيسية`} className="khedmty-global-brand flex items-center gap-2 text-xl font-black leading-none tracking-normal sm:text-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PRODUCT.logo.mark} alt="" width={30} height={30} className="h-[30px] w-[30px] rounded-[7px]" />
          <span>{PRODUCT.nameAr}</span>
        </Link>
        {children}
        <SideNavigation role={activeRole} userId={user?.id ?? "guest"} />
      </body>
    </html>
  );
}
