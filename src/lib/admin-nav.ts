import type { NavItem } from "@/components/ui/shell";

/** The admin area's own navigation. Only pages that exist are listed. */
export const adminNav: NavItem[] = [
  { href: "/admin", label: "لوحة الإدارة", icon: "home", group: "المنصة" },
  { href: "/admin/stores", label: "المتاجر والاشتراكات", icon: "store", group: "المنصة" },
  { href: "/admin/users", label: "الحسابات والمتاجر", icon: "users", group: "المنصة" },
  { href: "/admin/orders", label: "الطلبات", icon: "receipt", group: "المنصة" },
  { href: "/admin/payments", label: "المدفوعات والإيصالات", icon: "wallet", group: "المنصة" },
  { href: "/admin/reports", label: "التقارير", icon: "chart", group: "المنصة" },
  { href: "/admin/refunds", label: "الاسترداد اليدوي", icon: "wallet", group: "المنصة" },
  { href: "/admin/complaints", label: "الشكاوى", icon: "alert", group: "المنصة" },
  { href: "/admin/identity", label: "هويات الأشخاص", icon: "shield", group: "المنصة" },
  { href: "/admin/administrators", label: "الإدارة والصلاحيات", icon: "users", group: "الإدارة" },
  { href: "/admin/settings", label: "الإعدادات", icon: "settings", group: "الإدارة" },
  { href: "/admin/security", label: "الأمان", icon: "alert", group: "الإدارة" },
];
