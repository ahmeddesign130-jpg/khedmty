import { prisma } from "@/lib/prisma";

/**
 * The delivery chain.
 *
 * A مندوب carries an order inside his governorate; a دليفري takes it from him to
 * the customer's door. Each of them is offered the order, accepts or rejects it,
 * and then presses two buttons: took it, handed it over. A refusal goes back to
 * the store.
 *
 * Two rules hold everywhere in this file:
 *   - a courier acts only on an order assigned to him, checked against his own
 *     profile row, never against an id sent from the page;
 *   - a rejection puts the order back in the pool instead of leaving it on the
 *     person who said no.
 *
 * No amount is computed here. The shares live in the platform settings and stay
 * empty until the owner sets them, so every ledger row this writes records the
 * handover with the amount unset.
 */

export type CourierKind = "MANDEB" | "DELIVERY";
export type ChainResult = { ok: boolean; message: string };

const no = (message: string): ChainResult => ({ ok: false, message });

async function profileOf(userId: string, kind: CourierKind) {
  return prisma.courierProfile.findUnique({ where: { userId } });
}

async function dispatchOf(orderId: string) {
  return prisma.orderDispatch.findUnique({ where: { orderId } });
}

/** Offer the order to one free مندوب in the order's governorate. */
export async function dispatchToMandeb(orderId: string, governorate: string): Promise<ChainResult> {
  const existing = await dispatchOf(orderId);
  if (existing?.mandebAcceptedAt) return no("A مندوب has already taken this order.");
  const mandeb = await prisma.courierProfile.findFirst({
    where: { kind: "MANDEB", governorate, available: true },
    orderBy: { createdAt: "asc" },
  });
  if (!mandeb) return no(`No مندوب is free in ${governorate} right now.`);

  await prisma.orderDispatch.upsert({
    where: { orderId },
    create: { orderId, governorate, mandebId: mandeb.id, mandebOfferedAt: new Date() },
    update: { governorate, mandebId: mandeb.id, mandebOfferedAt: new Date(), mandebAcceptedAt: null, mandebRejectedAt: null, mandebTakenAt: null },
  });
  return { ok: true, message: "The order was offered to a مندوب." };
}

/** The courier answers the offer. A rejection frees him and returns the order. */
export async function answerOffer(orderId: string, userId: string, kind: CourierKind, accept: boolean): Promise<ChainResult> {
  const profile = await profileOf(userId, kind);
  if (!profile || profile.kind !== kind) return no("This account is not registered for that role.");
  const dispatch = await dispatchOf(orderId);
  if (!dispatch) return no("This order has not been dispatched.");
  const assignedId = kind === "MANDEB" ? dispatch.mandebId : dispatch.deliveryId;
  if (assignedId !== profile.id) return no("This order is not assigned to you.");

  if (accept) {
    await prisma.orderDispatch.update({
      where: { orderId },
      data: kind === "MANDEB" ? { mandebAcceptedAt: new Date() } : { deliveryAcceptedAt: new Date() },
    });
    return { ok: true, message: "Accepted. The order is yours." };
  }

  await prisma.orderDispatch.update({
    where: { orderId },
    data:
      kind === "MANDEB"
        ? { mandebId: null, mandebRejectedAt: new Date(), mandebAcceptedAt: null }
        : { deliveryId: null, deliveryRejectedAt: new Date(), deliveryAcceptedAt: null },
  });
  return { ok: true, message: "Rejected. The order goes back to the pool." };
}

/** Button one: the courier has the order in his hands. */
export async function takeOrder(orderId: string, userId: string, kind: CourierKind): Promise<ChainResult> {
  const profile = await profileOf(userId, kind);
  if (!profile || profile.kind !== kind) return no("This account is not registered for that role.");
  const dispatch = await dispatchOf(orderId);
  if (!dispatch) return no("This order has not been dispatched.");
  if (kind === "MANDEB") {
    if (dispatch.mandebId !== profile.id) return no("This order is not assigned to you.");
    if (!dispatch.mandebAcceptedAt) return no("Accept the order before taking it.");
    if (dispatch.mandebTakenAt) return no("You have already taken this order.");
    await prisma.orderDispatch.update({ where: { orderId }, data: { mandebTakenAt: new Date() } });
    return { ok: true, message: "Taken. Hand it to the دليفري when he arrives." };
  }
  if (dispatch.deliveryId !== profile.id) return no("This order is not assigned to you.");
  if (!dispatch.deliveryAcceptedAt) return no("Accept the order before taking it.");
  if (dispatch.deliveryTakenAt) return no("You have already taken this order.");
  await prisma.orderDispatch.update({ where: { orderId }, data: { deliveryTakenAt: new Date() } });
  return { ok: true, message: "Taken. Deliver it to the customer." };
}

/**
 * Button two: the courier hands the order on — the مندوب to the دليفري, the
 * دليفري to the customer. Each handover is written to the money record with the
 * amount left empty, because the shares are not set.
 */
export async function handOver(orderId: string, userId: string, kind: CourierKind): Promise<ChainResult> {
  const profile = await profileOf(userId, kind);
  if (!profile || profile.kind !== kind) return no("This account is not registered for that role.");
  const dispatch = await dispatchOf(orderId);
  if (!dispatch) return no("This order has not been dispatched.");

  if (kind === "MANDEB") {
    if (dispatch.mandebId !== profile.id) return no("This order is not assigned to you.");
    if (!dispatch.mandebTakenAt) return no("Take the order before handing it over.");
    if (dispatch.handedAt) return no("This order has already been handed over.");
    // The دليفري who takes it from the مندوب, in the same governorate.
    const delivery = await prisma.courierProfile.findFirst({
      where: { kind: "DELIVERY", governorate: dispatch.governorate ?? profile.governorate, available: true },
      orderBy: { createdAt: "asc" },
    });
    await prisma.$transaction([
      prisma.orderDispatch.update({
        where: { orderId },
        data: {
          handedAt: new Date(),
          deliveryId: delivery?.id ?? null,
          deliveryOfferedAt: delivery ? new Date() : null,
        },
      }),
      prisma.orderMoneyEvent.create({
        data: { orderId, kind: "MANDEB_HANDOVER", fromParty: "MANDOUB", toParty: "DELIVERY", actorId: userId, amount: null, note: "Handed to the دليفري." },
      }),
    ]);
    return { ok: true, message: delivery ? "Handed over. The دليفري has it." : "Handed over, but no دليفري is free in this governorate yet." };
  }

  if (dispatch.deliveryId !== profile.id) return no("This order is not assigned to you.");
  if (!dispatch.deliveryTakenAt) return no("Take the order before handing it over.");
  if (dispatch.deliveredAt) return no("This order has already been delivered.");
  if (dispatch.refusedAt) return no("The customer refused this order, so there is nothing to hand over.");
  await prisma.$transaction([
    prisma.orderDispatch.update({ where: { orderId }, data: { deliveredAt: new Date() } }),
    prisma.orderMoneyEvent.create({
      data: { orderId, kind: "DELIVERY_HANDOVER", fromParty: "DELIVERY", toParty: "CUSTOMER", actorId: userId, amount: null, note: "Delivered to the customer." },
    }),
  ]);
  return { ok: true, message: "Delivered." };
}

/** The customer refused it: the order goes back to the store and is recorded. */
export async function refuseAtTheDoor(orderId: string, userId: string): Promise<ChainResult> {
  const profile = await profileOf(userId, "DELIVERY");
  if (!profile) return no("This account is not registered as a دليفري.");
  const dispatch = await dispatchOf(orderId);
  if (!dispatch || dispatch.deliveryId !== profile.id) return no("This order is not assigned to you.");
  if (!dispatch.deliveryTakenAt) return no("Take the order before recording a refusal.");
  await prisma.$transaction([
    prisma.orderDispatch.update({ where: { orderId }, data: { refusedAt: new Date() } }),
    prisma.orderMoneyEvent.create({
      data: { orderId, kind: "DELIVERY_REFUSED", fromParty: "CUSTOMER", toParty: "MERCHANT", actorId: userId, amount: null, note: "The customer refused the order at the door." },
    }),
  ]);
  return { ok: true, message: "Recorded. The order goes back to the store." };
}
