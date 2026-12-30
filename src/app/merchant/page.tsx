import { redirect } from "next/navigation";

/**
 * A merchant's home.
 *
 * There is no screen of its own: the store's orders are where a merchant starts,
 * and that page already explains the state of the store (including "not active
 * yet"). This route exists so the address a merchant types answers instead of
 * saying the page does not exist.
 */
export default function MerchantHome() {
  redirect("/merchant/orders");
}
