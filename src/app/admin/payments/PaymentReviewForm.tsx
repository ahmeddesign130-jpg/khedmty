"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Props = { paymentId: string; action: (formData: FormData) => void | Promise<void>; hasReceipt: boolean; };
const aiLabels: Record<string, string> = {
  MATCH: "The visible amount matches at first glance",
  MISMATCH: "The visible amount does not match the amount due",
  NOT_RECEIPT: "The image does not look like a transfer receipt",
  UNCLEAR: "The result is unclear, review by hand",
};
export default function PaymentReviewForm({ paymentId, action, hasReceipt }: Props) {
  const router = useRouter();
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  async function analyzeReceipt() {
    if (!hasReceipt) return;
    const confirmed = window.confirm("A temporary copy of the receipt image will be sent to an outside analysis service to read the amount and the visible details. The analysis only helps; it does not confirm the money arrived. Do you want to continue?");
    if (!confirmed) return;
    setAiBusy(true);
    setAiMessage("");
    try {
      const response = await fetch(`/api/admin/payments/${paymentId}/analyze`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not analyse the receipt.");
      const status = aiLabels[data.analysis?.status] || "The assisted analysis finished";
      setAiMessage(`${status}. Amount read: ${data.analysis?.amount ?? "Unclear"} EGP. Confidence: ${data.analysis?.confidence ?? 0}%.`);
      router.refresh();
    } catch (error) {
      setAiMessage(error instanceof Error ? error.message : "Could not analyse the receipt.");
    } finally {
      setAiBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const status = submitter?.value;
    const data = new FormData(event.currentTarget);
    if (status === "REJECTED" && !String(data.get("reviewNote") || "").trim()) {
      event.preventDefault();
      window.alert("Write the reason for rejecting the receipt first.");
      return;
    }
    const message = status === "APPROVED"
      ? "Have you checked the reference number, the amount and the date, and confirmed the money arrived yourself? The automatic analysis does not confirm it."
      : "Are you sure about rejecting the receipt? The reason goes to the customer.";
    if (!window.confirm(message)) event.preventDefault();
  }
  return <div className="mt-5 space-y-4">
    <section className="rounded-xl border border-violet-100 bg-violet-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="font-black text-slate-900">Check the receipt with AI</h3><p className="mt-1 text-xs leading-6 text-slate-600">It reads the amount, the currency and the reference number visible in the image. It does not confirm the transfer actually arrived, and it never approves the payment on its own.</p></div>
        <button type="button" onClick={analyzeReceipt} disabled={aiBusy || !hasReceipt} className="rounded-xl bg-violet-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">{aiBusy ? "Analysing..." : "Analyse the receipt"}</button>
      </div>
      {aiMessage && <p role="status" aria-live="polite" className="mt-3 rounded-lg bg-white p-3 text-sm font-bold text-slate-700">{aiMessage}</p>}
      <p className="mt-2 text-xs text-slate-500">Check the transfer in the receiving wallet yourself before pressing &quot;Confirm the amount arrived&quot;.</p>
    </section>
    <form action={action} onSubmit={submit} className="space-y-3">
      <input type="hidden" name="id" value={paymentId}/>
      <label className="block text-sm font-bold">Transfer reference (for review)
        <input name="transferReference" maxLength={120} className="mt-2 w-full rounded-xl border p-3" placeholder="Enter the reference number once you have matched it"/>
      </label>
      <label className="block text-sm font-bold">Transfer date
        <input name="transferDate" type="datetime-local" className="mt-2 w-full rounded-xl border p-3"/>
      </label>
      <label className="block text-sm font-bold">Team note / reason for rejection
        <textarea name="reviewNote" rows={2} maxLength={1000} className="mt-2 w-full rounded-xl border p-3"/>
      </label>
      <div className="flex flex-wrap gap-3">
        <button name="status" value="APPROVED" className="rounded-xl bg-green-600 px-5 py-3 font-bold text-white">Confirm the amount arrived</button>
        <button name="status" value="REJECTED" formNoValidate className="rounded-xl bg-red-600 px-5 py-3 font-bold text-white">Reject the receipt</button>
      </div>
    </form>
  </div>;
}
