import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import "./site-preferences.css";
import "./wasetpay-redesign.css";
import "./ui-system.css";
import "./design/tokens.css";
import "./design/components.css";
import { SideNavigation } from "@/components/side-navigation";
import { HeaderAutoHide } from "@/components/header-autohide";
import { PreferenceInitializer } from "@/components/preference-initializer";
import { SiteSoundEffects } from "@/components/site-sound-effects";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { CART_COOKIE, parseCart } from "@/lib/cart.mjs";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { PwaInstall } from "@/components/pwa-install";
import { PRODUCT, productBaseUrl, productUrl } from "@/config/product.mjs";
import { arabicSans, interfaceFont } from "./fonts";
import { FontPreferenceLoader } from "@/components/font-preference-loader";

// The mark and its sizes come from the config, next to the name.
const logoUrl = productUrl(PRODUCT.logo.icon512);


const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: `${PRODUCT.name} ${PRODUCT.line}`,
      alternateName: `${PRODUCT.name} ${PRODUCT.line}`,
      url: productUrl("/"),
    },
    {
      "@type": "Organization",
      name: PRODUCT.name,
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
  title: `${PRODUCT.name} | ${PRODUCT.line}`,
  description: "The Egyptian store marketplace: order from verified stores in your city, pay cash on delivery, and the store quotes the delivery for your address.",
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
    title: `${PRODUCT.name} | ${PRODUCT.line}`,
    description: "Order from verified stores in your city, pay cash on delivery, and the store quotes the delivery for your address.",
    siteName: `${PRODUCT.name} | ${PRODUCT.line}`,
    locale: "ar_EG",
    type: "website",
    images: [
      {
        url: logoUrl,
        width: 512,
        height: 512,
        alt: `${PRODUCT.name} logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${PRODUCT.name} | ${PRODUCT.line}`,
    description: "Order from verified stores in your city, pay cash on delivery, and the store quotes the delivery for your address.",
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
  themeColor: "#131921",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const activeRole = user?.status === "ACTIVE" ? user.role : null;
  // The cart lives in a cookie, so the phone bar can say how many items are
  // waiting without asking the database on every page.
  let cartCount = 0;
  try {
    const cartCookie = (await cookies()).get(CART_COOKIE)?.value;
    cartCount = parseCart(cartCookie).reduce((sum: number, line: { quantity: number }) => sum + line.quantity, 0);
  } catch {
    cartCount = 0;
  }
  // The chosen language, read before anything renders so the first paint is in the
  // right direction instead of flipping after hydration.
  const locale = ((await cookies()).get("tg-locale")?.value === "ar" ? "ar" : "en") as "ar" | "en";

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={`${interfaceFont.variable} ${arabicSans.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
      </head>
      <body className={activeRole ? "has-side-navigation" : undefined}>
        <PreferenceInitializer userId={user?.id ?? "guest"} />
        <FontPreferenceLoader />
        <HeaderAutoHide />
        <SiteSoundEffects />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        {/* The mark alone, pinned to one side. A word beside it made a pill wide
            enough to run into a page's own header, so the name lives in the
            accessible label instead of on the screen. */}
        <Link href="/" aria-label={`${PRODUCT.name} - Home`} className="khedmty-global-brand">
          <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
        </Link>
        {children}
        <PwaInstall />
        <MobileTabBar cartCount={cartCount} signedIn={Boolean(activeRole)} name={user?.displayName ?? ""} />
        <SideNavigation role={activeRole} userId={user?.id ?? "guest"} />
      </body>
    </html>
  );
}
