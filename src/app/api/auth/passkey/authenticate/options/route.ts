import { NextRequest, NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { passkeyRpId, requestHost, savePasskeyChallenge } from "@/lib/passkeys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    // The relying party is the host this request arrived on, so a key made on
    // another host is simply not offered here instead of failing at the server.
    const rpID = passkeyRpId(requestHost(req.headers));
    if (!rpID) return NextResponse.json({ error: "تعذر تحديد عنوان الموقع." }, { status: 400 });
    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: "required",
    });
    await savePasskeyChallenge(options.challenge, "authenticate");
    return NextResponse.json(options);
  } catch (error) {
    console.error("Passkey authentication options failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "تعذر بدء تسجيل الدخول بالبصمة." }, { status: 500 });
  }
}
