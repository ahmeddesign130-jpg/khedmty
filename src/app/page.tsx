import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();

  // Make the official root URL open the POS application directly.
  if (!user) redirect("/login");
  if (user.role === "CASHIER") redirect("/pos/sales");
  if (user.role === "SUPER_ADMIN" || user.role === "STORE_MANAGER") redirect("/pos");

  redirect("/login");
}
