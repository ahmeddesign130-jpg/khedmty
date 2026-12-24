"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * The store quotes the delivery for one order.
 *
 * The customer has already placed the order; what is missing is the store's answer
 * about this address. Once it is entered the order carries the delivery price and
 * the full total, and the customer sees both before paying.
 */
export default function DeliveryQuoteForm({ orderId, quoted }: { orderId: string; quoted: number | null }) {
  const router = useRouter();
  const [value, setValue] = useState(quoted === null ? "" : String(quoted));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!/^\d{1,6}$/.test(value.trim())) {
      setError("Enter the delivery price in whole pounds.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/merchant/orders/${orderId}/delivery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deliveryFee: Number(value) }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Could not save the delivery price.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the delivery price.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: "var(--s-2)", marginTop: "var(--s-2)" }}>
      <label style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
        Delivery price for this order
        <input
          value={value}
          onChange={(event) => setValue(event.target.value.replace(/[^\d]/g, ""))}
          inputMode="numeric"
          placeholder="For example 40"
          style={{ marginInlineStart: 8, width: 120, padding: "6px 10px", borderRadius: 10, border: "1px solid var(--border)" }}
        />
      </label>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--s-2)" }}>
        <button type="submit" className="gx-btn gx-btn-primary" disabled={busy}>
          {busy ? "Saving..." : quoted === null ? "Quote the delivery" : "Update the delivery"}
        </button>
        <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
          The customer sees the delivery price and the full total before paying.
        </span>
      </div>
      {error ? <span style={{ color: "var(--danger, #b91c1c)", fontSize: "var(--text-sm)" }}>{error}</span> : null}
    </form>
  );
}
