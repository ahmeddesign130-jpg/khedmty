"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function PosVoidSaleButton({ saleId }: { saleId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function reverse(action: "VOID" | "REFUND") {
    const promptText = action === "REFUND"
      ? "اكتب سبب المرتجع الكامل:"
      : "اكتب سبب إلغاء الفاتورة:";
    const note = window.prompt(promptText);
    if (!note || note.trim().length < 3) return;

    const confirmed = window.confirm(
      action === "REFUND"
        ? "تأكيد مرتجع كامل؟ سيتم إعادة كل الكميات للمخزون وتغيير حالة الفاتورة."
        : "تأكيد إلغاء الفاتورة؟ سيتم إعادة كل الكميات للمخزون.",
    );
    if (!confirmed) return;

    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/pos/sales/" + saleId, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "تعذر تنفيذ العملية.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-end justify-end gap-2">
      <button onClick={() => reverse("REFUND")} disabled={busy} className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-800 disabled:opacity-50">
        {busy ? "جارٍ التنفيذ..." : "مرتجع كامل"}
      </button>
      <button onClick={() => reverse("VOID")} disabled={busy} className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-50">
        إلغاء الفاتورة
      </button>
      {error && <small className="w-full text-red-600">{error}</small>}
    </span>
  );
}
