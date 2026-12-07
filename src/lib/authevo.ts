export class AuthevoError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) {
    super("Authevo request failed");
    this.name = "AuthevoError";
    this.status = status;
    this.code = code;
  }
}

export function normalizeEgyptianPhone(phone: string): string {
  const value = phone.replace(/[\s-]/g, "");
  if (!/^01[0125]\d{8}$/.test(value)) throw new Error("Invalid Egyptian phone number");
  return `+2${value}`;
}

async function authevoRequest(path: string, body: Record<string, string>) {
  const key = process.env.AUTHEVO_KEY;
  if (!key) throw new Error("AUTHEVO_KEY is not configured");
  const response = await fetch(`https://api.authevo.dev/v1/otp/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const payload = await response.json().catch(() => null) as
    | { data?: { status?: string; verified?: boolean; expires_in?: number }; error?: { code?: string } }
    | null;
  if (!response.ok) {
    // Do not expose provider internals or any credential to the browser.
    throw new AuthevoError(response.status, payload?.error?.code || "PROVIDER_ERROR");
  }
  return payload;
}

export async function sendWhatsAppOtp(phone: string, language: "ar" | "en" = "ar") {
  const result = await authevoRequest("send", { phone, language });
  if (result?.data?.status !== "sent") throw new AuthevoError(502, "DELIVERY_NOT_CONFIRMED");
  return { expiresIn: result.data.expires_in ?? 600 };
}

export async function verifyWhatsAppOtp(phone: string, code: string) {
  if (!/^\d{6}$/.test(code)) return false;
  try {
    const result = await authevoRequest("verify", { phone, code });
    return result?.data?.verified === true;
  } catch (error) {
    if (error instanceof AuthevoError && [400, 410, 422].includes(error.status)) return false;
    throw error;
  }
}
