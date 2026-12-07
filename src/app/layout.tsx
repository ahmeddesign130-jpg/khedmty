import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import "./site-preferences.css";
import "./wasetpay-redesign.css";
import { SideNavigation } from "@/components/side-navigation";
import { PreferenceInitializer } from "@/components/preference-initializer";
import { getCurrentUser } from "@/lib/auth";

const logoUrl = "https://khedmty-swart.vercel.app/khedmty-logo.jpg";


const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "خِدمتي",
      alternateName: "Khedmty",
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
  title: "خِدمتي | وسيطك المالي بخطوات أوضح",
  description: "خِدمتي تجهّز تجربة منظمة لطلبات الوساطة المالية، مع وضوح العمولة ومراجعة الإدارة وحماية بيانات المستخدمين.",
  applicationName: "Khedmty",
  metadataBase: new URL("https://khedmty-swart.vercel.app"),
  icons: {
    icon: [{ url: "/khedmty-logo.jpg", type: "image/jpeg" }],
    apple: [{ url: "/khedmty-logo.jpg", type: "image/jpeg" }],
  },
  openGraph: {
    title: "خِدمتي | وسيطك المالي بخطوات أوضح",
    description: "تجربة منظمة لطلبات الوساطة المالية مع مراجعة وخصوصية أوضح.",
    siteName: "خِدمتي",
    locale: "ar_EG",
    type: "website",
    images: [
      {
        url: logoUrl,
        width: 1200,
        height: 630,
        alt: "شعار خِدمتي",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "خِدمتي | مهارتك تستحق التميز",
    description: "منصة موثوقة للخدمات المستقلة.",
    images: [logoUrl],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#14213D",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const activeRole = user?.status === "ACTIVE" ? user.role : null;
  return (
    <html lang="ar" dir="rtl">
      <body className={activeRole ? "has-side-navigation" : undefined}>
        <PreferenceInitializer userId={user?.id ?? "guest"} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <Link href="/" aria-label="خِدمتي - الصفحة الرئيسية" className="khedmty-global-brand text-xl font-black leading-none tracking-normal sm:text-2xl">خِدمتي</Link>
        {children}
        <SideNavigation role={activeRole} userId={user?.id ?? "guest"} />
      </body>
    </html>
  );
}
