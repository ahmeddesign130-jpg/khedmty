import type { NavItem } from "@/components/ui/shell";

/** The admin area's own navigation. Only pages that exist are listed. */
export const adminNav: NavItem[] = [
  { href: "/admin", label: "لوحة الإدارة", icon: "home", group: "المنصة" },
  { href: "/admin/stores", label: "المتاجر والاشتراكات", icon: "store", group: "المنصة" },
  { href: "/admin/complaints", label: "الشكاوى", icon: "alert", group: "المنصة" },
  { href: "/admin/settings", label: "الإعدادات", icon: "settings", group: "الإدارة" },
  { href: "/admin/security", label: "الأمان", icon: "alert", group: "الإدارة" },
];
