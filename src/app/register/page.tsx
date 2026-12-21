import { redirect } from "next/navigation";

// Opening a store replaced the old staff-registration door: a merchant registers
// the store, not a cashier account.
export default function RegisterPage() {
  redirect("/open-store");
}
