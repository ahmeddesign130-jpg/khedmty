import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

/**
 * One way for an API to fail.
 *
 * The person gets a message they can act on and a short reference they can quote.
 * The log gets the same reference next to the real cause, so a report of "it said
 * تعذر تنفيذ العملية" can be traced to the exact failure instead of being a guess.
 *
 * The message stays generic on purpose: an API should not hand a database error
 * to a customer. The reference is what makes the generic message honest.
 */
export function failureRef() {
  return randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
}

export function failureResponse(error, { label, message, status = 500 }) {
  const ref = failureRef();
  console.error(`[api] ${label} failed ref=${ref}`, {
    name: error instanceof Error ? error.name : typeof error,
    message: error instanceof Error ? error.message.split("\n").slice(-1)[0] : String(error),
    code: typeof error === "object" && error !== null && "code" in error ? String(error.code) : undefined,
  });
  return NextResponse.json({ message: `${message} (رقم المرجع: ${ref})` }, { status });
}

/**
 * The same idea for a route that answers with `{ success: false, message }`.
 * Kept as its own function so no caller has to reshape its response.
 */
export function failureResponseShape(error, { label, message, status = 500 }) {
  const ref = failureRef();
  console.error(`[api] ${label} failed ref=${ref}`, {
    name: error instanceof Error ? error.name : typeof error,
    message: error instanceof Error ? error.message.split("\n").slice(-1)[0] : String(error),
  });
  return NextResponse.json({ success: false, message: `${message} (رقم المرجع: ${ref})` }, { status });
}
