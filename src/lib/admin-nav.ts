import type { NavItem } from "@/components/ui/shell";

/**
 * The admin area's own navigation. Only pages that exist are listed.
 *
 * The labels are written in the language the site is built in, like every other
 * screen, and the Arabic comes from the copy file. They used to be written in
 * Arabic here, which is why the menu was Arabic while the page beside it was
 * English on the same screen.
 */
export const adminNav: NavItem[] = [
  { href: "/admin", label: "Admin console", icon: "home", group: "Platform" },
  { href: "/admin/stores", label: "Stores and subscriptions", icon: "store", group: "Platform" },
  { href: "/admin/users", label: "Accounts and stores", icon: "users", group: "Platform" },
  { href: "/admin/orders", label: "Orders", icon: "receipt", group: "Platform" },
  { href: "/admin/payments", label: "Payments and receipts", icon: "wallet", group: "Platform" },
  { href: "/admin/reports", label: "Reports", icon: "chart", group: "Platform" },
  { href: "/admin/refunds", label: "Refunds by hand", icon: "wallet", group: "Platform" },
  { href: "/admin/complaints", label: "Complaints", icon: "alert", group: "Platform" },
  { href: "/admin/identity", label: "Identity documents", icon: "shield", group: "Platform" },
  { href: "/admin/administrators", label: "Admins and permissions", icon: "users", group: "Administration" },
  { href: "/admin/settings", label: "Settings", icon: "settings", group: "Administration" },
  { href: "/admin/security", label: "Security centre", icon: "alert", group: "Administration" },
];
