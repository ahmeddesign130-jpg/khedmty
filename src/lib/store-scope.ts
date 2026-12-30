import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * The one store an account may act on, resolved from the account itself.
 *
 * The merchant till takes no store id from the address bar, a form field or a
 * query string: it asks this function, which looks the store up by the signed-in
 * account and nothing else. If the account owns no store, the answer is null and
 * the screen refuses. There is no fallback store, because a fallback is how one
 * merchant ends up reading another merchant's till.
 */
export type ScopedStore = {
  id: string;
  name: string;
  slug: string;
  status: string;
  subscriptionExpiresAt: Date | null;
};

export async function storeForAccount(): Promise<{ user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>; store: ScopedStore } | { user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>; store: null } | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const store = await prisma.store
    .findUnique({
      where: { ownerId: user.id },
      select: { id: true, name: true, slug: true, status: true, subscriptionExpiresAt: true },
    })
    .catch(() => null);
  return { user, store };
}
