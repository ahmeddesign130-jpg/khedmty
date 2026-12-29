import { redirect } from "next/navigation";

/**
 * Privacy lives inside the terms on purpose: there is one place that says what is
 * collected and who can see it, and a second page repeating it would drift from
 * the first. This route exists so the address a customer might guess answers
 * instead of 404ing.
 */
export default function PrivacyPage() {
  redirect("/terms");
}
