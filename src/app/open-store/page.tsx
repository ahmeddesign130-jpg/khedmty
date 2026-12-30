import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { OpenStoreForm } from "./OpenStoreForm";

/**
 * Step one: the account.
 *
 * A signed-in person is not asked to create a second account. They go to the
 * payment step, which already knows what to do with an account that has a
 * request in flight, a live store, or neither. This page is for the person who
 * arrives without an account.
 */
export default async function OpenStorePage() {
  const user = await getCurrentUser();
  if (user) redirect("/open-store/payment");
  return <OpenStoreForm />;
}
