"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { answerOffer, handOver, refuseAtTheDoor, takeOrder, type CourierKind } from "@/lib/delivery-chain";

/** The courier's own buttons. The account comes from the session, never the form. */
async function act(formData: FormData, kind: CourierKind, what: "answer" | "take" | "hand" | "refuse") {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/courier");
  const orderId = String(formData.get("orderId") || "");
  if (!orderId) return;
  if (what === "answer") await answerOffer(orderId, user.id, kind, String(formData.get("answer") || "") === "accept");
  if (what === "take") await takeOrder(orderId, user.id, kind);
  if (what === "hand") await handOver(orderId, user.id, kind);
  if (what === "refuse") await refuseAtTheDoor(orderId, user.id);
  revalidatePath("/courier");
}

export async function answerAsMandeb(formData: FormData) { await act(formData, "MANDEB", "answer"); }
export async function answerAsDelivery(formData: FormData) { await act(formData, "DELIVERY", "answer"); }
export async function takeAsMandeb(formData: FormData) { await act(formData, "MANDEB", "take"); }
export async function takeAsDelivery(formData: FormData) { await act(formData, "DELIVERY", "take"); }
export async function handAsMandeb(formData: FormData) { await act(formData, "MANDEB", "hand"); }
export async function handAsDelivery(formData: FormData) { await act(formData, "DELIVERY", "hand"); }
export async function refuseAsDelivery(formData: FormData) { await act(formData, "DELIVERY", "refuse"); }
