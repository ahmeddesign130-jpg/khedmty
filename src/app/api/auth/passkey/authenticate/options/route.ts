import { NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { PASSKEY_RP_ID, savePasskeyChallenge } from "@/lib/passkeys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const options = await generateAuthenticationOptions({
      rpID: PASSKEY_RP_ID,
      userVerification: "required",
    });
    await savePasskeyChallenge(options.challenge, "authenticate");
    return NextResponse.json(options);
  } catch (error) {
    console.error("Passkey authentication options failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "تعذر بدء تسجيل الدخول بالبصمة." }, { status: 500 });
  }
}
