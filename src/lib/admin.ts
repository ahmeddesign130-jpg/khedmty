import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

/**
 * The admin area is the platform owner's. Ownership is a role, not a store or a
 * staff record, so the check is one line and it happens before any page loads
 * data. Anyone else is sent back to the marketplace rather than shown a refusal.
 */
export async function requireOwner() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN") redirect("/");
  return user;
}
