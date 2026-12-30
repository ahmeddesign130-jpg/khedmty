/**
 * One name for each account role, in one place.
 *
 * The account page and the settings page both print the account type, and they
 * had drifted apart: settings had no entry for a merchant and quietly called it a
 * customer, so the same account was a merchant on one screen and a customer on
 * the next. An unknown role now prints itself rather than borrowing a name that
 * is wrong.
 */
export const ROLE_LABELS: Record<string, string> = {
  CUSTOMER: "Customer",
  PROVIDER: "Service provider",
  MERCHANT: "Merchant",
  STORE_MANAGER: "Store manager",
  CASHIER: "Cashier",
  SUPER_ADMIN: "Platform team",
};

export function roleLabel(role: string | null | undefined): string {
  if (!role) return ROLE_LABELS.CUSTOMER;
  return ROLE_LABELS[role] ?? role;
}

/**
 * Where a person's own screens start, and what to call the way back.
 *
 * A customer used to be offered "Back to the dashboard" pointing at the sign-in
 * page: a signed-in person tapping it was thrown back to a login form. Nobody is
 * sent to a sign-in page from inside their own account any more.
 */
export function homeForRole(role: string | null | undefined): { href: string; label: string } {
  switch (role) {
    case "SUPER_ADMIN":
    case "STORE_MANAGER":
      return { href: "/pos", label: "Back to the dashboard" };
    case "CASHIER":
      return { href: "/pos/sales", label: "Back to the till" };
    case "MERCHANT":
      return { href: "/merchant/orders", label: "Back to my store" };
    case "PROVIDER":
      return { href: "/provider/orders", label: "Back to my orders" };
    default:
      return { href: "/account", label: "Back to my account" };
  }
}
