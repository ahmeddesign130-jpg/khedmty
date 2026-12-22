import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

import { PRODUCT } from "@/config/product.mjs";
import { passkeyHost, passkeyOrigin, passkeyRpId, requestHost } from "@/lib/passkey-host.mjs";

/**
 * A passkey belongs to the host that created it, and a browser will not use it
 * anywhere else. So the relying party is read from the request that is asking,
 * never from a name written into the code or from the deployment's production
 * URL: when the product moves to another host, the keys made on the old one keep
 * working there, and the new host starts its own set.
 */
export const PASSKEY_RP_NAME = PRODUCT.nameAr;

// The host-bound helpers live in a plain module so the rules can be tested
// without a browser or a database. See src/lib/passkey-host.mjs.
export { passkeyHost, passkeyOrigin, passkeyRpId, requestHost };

const COOKIE_NAME = "khedmty_passkey_flow";

export function passkeyCookieOptions() {
  return {
    httpOnly: true,
    secure: true,
    sameSite: "strict" as const,
    path: "/api/auth/passkey",
    maxAge: 300,
  };
}

export async function savePasskeyChallenge(challenge: string, purpose: "register" | "authenticate", userId?: string) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await prisma.passkeyChallenge.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.passkeyChallenge.create({
    data: { tokenHash, challenge, purpose, userId: userId ?? null, expiresAt: new Date(Date.now() + 5 * 60 * 1000) },
  });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, passkeyCookieOptions());
}

export async function consumePasskeyChallenge(purpose: "register" | "authenticate", userId?: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  cookieStore.set(COOKIE_NAME, "", { ...passkeyCookieOptions(), maxAge: 0 });
  if (!token) return null;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.passkeyChallenge.findUnique({ where: { tokenHash } });
  await prisma.passkeyChallenge.deleteMany({ where: { tokenHash } });
  if (!record || record.purpose !== purpose || record.expiresAt <= new Date()) return null;
  if (userId && record.userId !== userId) return null;
  if (!userId && record.userId !== null) return null;
  return record;
}
