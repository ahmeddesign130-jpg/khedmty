import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

/**
 * The provider's home.
 *
 * This used to send everyone to the till, including the customer who had just
 * applied to become a provider. A provider now lands on their own orders, and
 * anyone else lands in their account.
 */
export default async function ProviderHome() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "PROVIDER") redirect("/provider/orders");
  redirect("/account");
}
