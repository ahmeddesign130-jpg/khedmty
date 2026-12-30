import { prisma } from "@/lib/prisma";

/**
 * Which staff accounts an actor may see and change.
 *
 * POS does not have a store tenant of its own yet, so the tenant key is the
 * manager who created the account (`User.staffOwnerId`). A STORE_MANAGER sees the
 * staff they created, plus anyone filed under the marketplace store they own.
 * The platform owner sees everything.
 *
 * It fails closed: an actor with no ownership evidence gets a scope that matches
 * nothing, so a bug here hides rows instead of exposing another business's staff.
 */
export type StaffActor = { id: string; role: string };

export type StaffScope = {
  where: {
    role: { in: ("STORE_MANAGER" | "CASHIER")[] };
    OR?: { staffOwnerId?: string; staffStoreId?: string }[];
  };
  storeId: string | null;
  isOwner: boolean;
};

const STAFF_ROLES = ["STORE_MANAGER", "CASHIER"] as const;

export async function staffScopeFor(actor: StaffActor): Promise<StaffScope> {
  if (actor.role === "SUPER_ADMIN") {
    return { where: { role: { in: [...STAFF_ROLES] } }, storeId: null, isOwner: true };
  }
  const owned = await prisma.store.findUnique({
    where: { ownerId: actor.id },
    select: { id: true },
  });
  const storeId = owned?.id ?? null;
  const or: { staffOwnerId?: string; staffStoreId?: string }[] = [{ staffOwnerId: actor.id }];
  if (storeId) or.push({ staffStoreId: storeId });
  return { where: { role: { in: [...STAFF_ROLES] }, OR: or }, storeId, isOwner: false };
}

/** True when the actor may see or change this staff row. */
export async function canManageStaff(
  actor: StaffActor,
  target: { id: string; staffOwnerId?: string | null; staffStoreId?: string | null },
): Promise<boolean> {
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role !== "STORE_MANAGER") return false;
  if (target.staffOwnerId && target.staffOwnerId === actor.id) return true;
  const owned = await prisma.store.findUnique({ where: { ownerId: actor.id }, select: { id: true } });
  return Boolean(owned && target.staffStoreId && target.staffStoreId === owned.id);
}
