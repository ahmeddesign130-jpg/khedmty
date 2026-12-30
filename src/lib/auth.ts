import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { withStoreRetry } from "@/lib/session-retry.mjs";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "khedmty_session";
const SESSION_DURATION = 60 * 60 * 24 * 7;
const PRIMARY_ADMIN_EMAIL = (process.env.PRIMARY_ADMIN_EMAIL || "ahmeddesign130@gmail.com").trim().toLowerCase();
// The owner may run more than one address. A comma-separated list is honoured so
// the account that runs the platform never depends on a single literal string.
const OWNER_EMAILS = new Set(
  [PRIMARY_ADMIN_EMAIL, ...(process.env.OWNER_EMAILS || "").split(",")]
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean),
);

type SessionUser = {
  id: string;
  role: "CUSTOMER" | "PROVIDER" | "STORE_MANAGER" | "CASHIER" | "SUPER_ADMIN" | "MERCHANT";
  status: "ACTIVE" | "PENDING" | "SUSPENDED";
  displayName?: string;
};

type AuthenticatedAccount = SessionUser & { email: string };

async function promote(user: AuthenticatedAccount): Promise<AuthenticatedAccount> {
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { role: "SUPER_ADMIN", status: "ACTIVE" },
    select: { role: true, status: true },
  });
  console.info("[auth] promoted account to platform owner", { userId: user.id });
  return { ...user, role: updated.role, status: updated.status };
}

// The platform owner holds every permission by definition. Ownership is resolved
// before any store, staff or role check: a configured owner address is promoted
// on sign-in, and if the deployment has no owner at all the first verified
// account to sign in becomes one, so the platform can never be left with nobody
// able to administer it.
async function configuredOwnerEmails(): Promise<Set<string>> {
  // The owner address can be changed from the admin settings screen, so the row
  // is read on sign-in rather than baked into the deployment.
  try {
    const settings = await prisma.platformSettings.findUnique({
      where: { id: "main" },
      select: { ownerEmail: true },
    });
    const fromRow = (settings?.ownerEmail || "").trim().toLowerCase();
    return fromRow ? new Set([...OWNER_EMAILS, fromRow]) : OWNER_EMAILS;
  } catch {
    return OWNER_EMAILS;
  }
}

async function rememberOwnerAddress(email: string) {
  // The owner address belongs in PlatformSettings so it can be changed later
  // without a redeploy. Written once, on the first sign-in that proves the
  // address, and never overwritten afterwards.
  try {
    const settings = await prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } });
    if (settings?.ownerEmail) return;
    if (settings) {
      await prisma.platformSettings.update({ where: { id: "main" }, data: { ownerEmail: email } });
    } else {
      await prisma.platformSettings.create({ data: { id: "main", ownerEmail: email } });
    }
  } catch {
    // The column may not exist yet on this deployment; the environment still decides.
  }
}

/** Whether an address is the configured platform owner, wherever the row is. */
export async function isOwnerEmail(email: string) {
  return (await configuredOwnerEmails()).has(email.trim().toLowerCase());
}

export async function ensurePrimaryAdmin(user: AuthenticatedAccount): Promise<AuthenticatedAccount> {
  const email = user.email.trim().toLowerCase();
  if ((await configuredOwnerEmails()).has(email)) {
    await rememberOwnerAddress(email);
    if (user.role === "SUPER_ADMIN" && user.status === "ACTIVE") return user;
    return promote(user);
  }
  if (user.role === "SUPER_ADMIN") return user;
  if (user.status !== "ACTIVE") return user;
  const owners = await prisma.user.count({ where: { role: "SUPER_ADMIN" } });
  if (owners > 0) return user;
  // No owner at all: only the earliest account can claim it, so a later sign-up
  // can never take ownership of the platform.
  const earliest = await prisma.user.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } });
  if (earliest?.id !== user.id) return user;
  return promote(user);
}

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(secret);
}

export async function createSession(user: SessionUser): Promise<string> {
  const token = await new SignJWT({ id: user.id })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });
  return token;
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DURATION,
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
  } catch (error) {
    console.error("[auth-session] cookie_read_failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return null;
  }

  let userId: string;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.id !== "string") return null;
    userId = payload.id;
  } catch (error) {
    console.warn("[auth-session] jwt_verification_failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return null;
  }

  // A read that fails here is a store failure, not a missing session: it is
  // retried, and then raised, so the page can offer a retry instead of showing a
  // login screen to someone who is still signed in.
  {
    const account = await withStoreRetry(
      () =>
        prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, email: true, role: true, status: true, displayName: true, bannedAt: true },
        }),
      { label: "database_lookup" },
    );
    if (!account) return null;
    const user = await withStoreRetry(() => ensurePrimaryAdmin(account), { label: "primary_admin" });
    if (user.status === "SUSPENDED") return null;
    // A ban ends the session as well as the sign-in: an open tab does not outlive it.
    if (account.bannedAt) return null;
    // Every signed-in person holds a session. Staff roles open the POS; customers
    // and merchants are the marketplace's own accounts and must be able to sign
    // in and stay signed in. The POS gates are on the POS routes, not here.
    if (!["SUPER_ADMIN", "STORE_MANAGER", "CASHIER", "MERCHANT", "CUSTOMER", "PROVIDER"].includes(user.role)) return null;
    return { id: user.id, role: user.role, status: user.status, displayName: user.displayName };
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
