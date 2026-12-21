import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import "./site-preferences.css";
import "./wasetpay-redesign.css";
import "./ui-system.css";
import { SideNavigation } from "@/components/side-navigation";
import { PreferenceInitializer } from "@/components/preference-initializer";
import { SiteSoundEffects } from "@/components/site-sound-effects";
import { getCurrentUser } from "@/lib/auth";

const logoUrl = "https://khedmty-swart.vercel.app/khedmty-logo.jpg";


const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "خِدمتي POS",
      alternateName: "Khedmty POS",
      url: "https://khedmty-swart.vercel.app/",
    },
    {
      "@type": "Organization",
      name: "خِدمتي",
      alternateName: "Khedmty",
      url: "https://khedmty-swart.vercel.app/",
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
  title: "خِدمتي POS | نظام نقاط البيع",
  description: "نظام نقاط بيع لإدارة الكاشير والفواتير والمنتجات والمخزون والمشتريات وتقارير المتجر.",
  applicationName: "Khedmty POS",
  metadataBase: new URL("https://khedmty-swart.vercel.app"),
  icons: {
    icon: [{ url: "/khedmty-logo.jpg", type: "image/jpeg" }],
    apple: [{ url: "/khedmty-logo.jpg", type: "image/jpeg" }],
  },
  openGraph: {
    title: "خِدمتي POS | إدارة متجرك بسهولة",
    description: "كاشير ومخزون وفواتير ومشتريات وتقارير في نظام نقاط بيع واحد.",
    siteName: "خِدمتي POS",
    locale: "ar_EG",
    type: "website",
    images: [
      {
        url: logoUrl,
        width: 1200,
        height: 630,
        alt: "شعار خِدمتي POS",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "خِدمتي POS | نظام نقاط البيع",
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
        <Link href="/" aria-label="خِدمتي - الصفحة الرئيسية" className="khedmty-global-brand text-xl font-black leading-none tracking-normal sm:text-2xl">خِدمتي</Link>
        {children}
        <SideNavigation role={activeRole} userId={user?.id ?? "guest"} />
      </body>
    </html>
  );
}
