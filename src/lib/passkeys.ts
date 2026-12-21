import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

import { PRODUCT, productHost } from "@/config/product.mjs";

// A passkey is bound to the host that created it, so this reads the host the
// deployment is served from rather than a name written into the code. When a
// domain is configured in src/config/product.mjs, this follows it.
const SITE_HOST = productHost();
export const PASSKEY_RP_ID = SITE_HOST;
export const PASSKEY_RP_NAME = PRODUCT.nameAr;
export const PASSKEY_ORIGIN = SITE_HOST ? `https://${SITE_HOST}` : "";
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
