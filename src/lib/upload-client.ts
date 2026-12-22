/**
 * One file up from the browser, one stored value back.
 *
 * The server decides where a file goes and returns a ticket. Cloudinary takes a
 * signed POST straight from the browser, so a phone photo never passes through a
 * serverless function; the older Supabase path is a signed PUT. The value to
 * store is a public URL for a logo and a private asset id for an ID or a
 * receipt, which is exactly what the ticket says.
 */
export async function uploadFile(file: File, kind: string, label: string, extra: Record<string, unknown> = {}): Promise<string> {
  const ticket = await fetch("/api/uploads/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...extra, kind, name: file.name, mimeType: file.type, size: file.size }),
  }).then((response) => response.json());

  if (!ticket.uploadUrl) throw new Error(ticket.message || `تعذر تجهيز رفع ${label}.`);

  if (ticket.provider === "cloudinary") {
    const body = new FormData();
    for (const [key, value] of Object.entries(ticket.fields || {})) body.append(key, String(value));
    body.append("file", file);
    const response = await fetch(ticket.uploadUrl, { method: "POST", body });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.error?.message || `فشل رفع ${label}.`);
    const stored = ticket.store === "secure_url" ? data.secure_url : data.public_id;
    if (!stored) throw new Error(`لم يُعِد التخزين مسار ${label}.`);
    return String(stored);
  }

  const upload = await fetch(ticket.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
  if (!upload.ok) throw new Error(`فشل رفع ${label}.`);
  return String(ticket.objectPath || "");
}
