"use client";
import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { uploadFile } from "@/lib/upload-client";

type Item = { file: File; objectPath: string };
export default function DeliveryUploadForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  function choose(event: ChangeEvent<HTMLInputElement>) {
    setFiles(Array.from(event.target.files || []));
    setError("");
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!files.length) { setError("Attach at least one file before delivering."); return; }
    if (files.length > 10) { setError("At most 10 files at a time."); return; }
    setBusy(true);
    try {
      const uploaded: Item[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setStatus(`Uploading file ${i + 1} of ${files.length}...`);
        const objectPath = await uploadFile(file, "delivery", `File ${file.name}`, { orderId });
        uploaded.push({ file, objectPath });
      }
      setStatus("Sending the files to the team for review...");
      const saveResponse = await fetch(`/api/orders/${orderId}/delivery`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: uploaded.map(({ file, objectPath }) => ({
          objectPath, fileName: file.name, mimeType: file.type, sizeBytes: file.size,
        })) }),
      });
      const saved = await saveResponse.json();
      if (!saveResponse.ok) throw new Error(saved.message || "Could not record the delivery files.");
      setStatus("The files were sent to the team for review. The customer is notified once the delivery is approved.");
      setFiles([]);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something unexpected went wrong.");
    } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="mt-4 rounded-xl border border-orange-100 bg-orange-50/50 p-4 space-y-3">
    <label className="block text-sm font-bold text-slate-800">The final work files
      <input type="file" multiple onChange={choose} accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,application/pdf,application/zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="mt-2 block w-full rounded-xl border border-slate-200 bg-white p-3 text-sm" />
    </label>
    <p className="text-xs leading-6 text-slate-500">Up to 10 files, 50 MB each. The order cannot be delivered without the files. Only the customer who placed the order and the team see them.</p>
    {files.length > 0 && <p className="text-sm font-bold text-slate-700">{files.length} files chosen</p>}
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
    {status && <p role="status" aria-live="polite" className="rounded-lg bg-blue-50 p-3 text-sm font-bold text-blue-700">{status}</p>}
    <button type="submit" disabled={busy || !files.length} className="w-full rounded-xl bg-green-600 px-4 py-3 font-black text-white disabled:opacity-50">{busy ? "Delivering..." : "Send the work to the team for review"}</button>
  </form>;
}
