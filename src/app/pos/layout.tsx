import type { Metadata } from "next";
import { PRODUCT } from "@/config/product.mjs";

/**
 * The till. Only a signed-in merchant with an active subscription reaches it,
 * and it is never indexed or shared as a public page.
 */
export const metadata: Metadata = {
  title: `${PRODUCT.nameAr} | نظام نقاط البيع`,
  description: "نظام نقاط بيع لإدارة الكاشير والفواتير والمنتجات والمخزون والمشتريات وتقارير المتجر.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PosLayout({ children }: { children: React.ReactNode }) {
  return children;
}
