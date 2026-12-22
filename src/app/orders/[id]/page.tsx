import { redirect } from "next/navigation";

/**
 * A single order's own page is not built yet. Until it is, the order list is
 * where a customer lands, never the till's sales history.
 */
export default function LegacyOrderDetailRedirect() {
  redirect("/orders");
}
