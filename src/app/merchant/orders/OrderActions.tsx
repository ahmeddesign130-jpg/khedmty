"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const NEXT: Record<string, { status: string; label: string }[]> = {
  PENDING_PAYMENT: [
    { status: "PAID", label: "Confirm the payment" },
    { status: "CANCELLED", label: "Cancel" },
  ],
  PAID: [
    { status: "PREPARING", label: "Start preparing" },
    { status: "CANCELLED", label: "Cancel" },
  ],
  PREPARING: [
    { status: "SHIPPED", label: "Shipped" },
    { status: "CANCELLED", label: "Cancel" },
  ],
  SHIPPED: [
    { status: "OUT_FOR_DELIVERY", label: "Out for delivery" },
    { status: "DELIVERED", label: "Delivered" },
  ],
  OUT_FOR_DELIVERY: [
    { status: "DELIVERED", label: "Delivered" },
    { status: "DELIVERY_REFUSED", label: "The customer refused it" },
  ],
  DELIVERY_REFUSED: [{ status: "RETURNED", label: "It is back at the store" }],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

/** Only the moves that are valid from where this order stands. */
export default function OrderActions({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const options = NEXT[status] || [];

  async function move(next: string, label: string) {
    if (next === "CANCELLED" && !window.confirm(`Cancel the order? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/merchant/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Could not run "${label}".`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  if (!options.length) return null;

  return (
    <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
      {options.map((option) => (
        <button
          key={option.status}
          type="button"
          className={option.status === "CANCELLED" ? "gx-btn gx-btn-secondary" : "gx-btn gx-btn-primary"}
          disabled={busy}
          onClick={() => move(option.status, option.label)}
        >
          {option.label}
        </button>
      ))}
      {error ? <span style={{ color: "var(--danger, #b42318)", fontSize: "var(--text-xs)" }}>{error}</span> : null}
    </div>
  );
}
