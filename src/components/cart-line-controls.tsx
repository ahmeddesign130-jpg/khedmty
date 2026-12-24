"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** The quantity and remove controls on one cart line. */
export function CartLineControls({ productId, quantity }: { productId: string; quantity: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function call(action: string, nextQuantity?: number) {
    setBusy(true);
    try {
      await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, productId, quantity: nextQuantity }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--s-2)" }}>
      <button
        type="button"
        className="gx-btn gx-btn-secondary"
        aria-label="Decrease the quantity"
        disabled={busy || quantity <= 1}
        onClick={() => call("set", quantity - 1)}
        style={{ minWidth: 40, padding: "0 10px" }}
      >
        −
      </button>
      <span style={{ minWidth: 28, textAlign: "center", fontWeight: 800 }}>{quantity}</span>
      <button
        type="button"
        className="gx-btn gx-btn-secondary"
        aria-label="Increase the quantity"
        disabled={busy || quantity >= 99}
        onClick={() => call("set", quantity + 1)}
        style={{ minWidth: 40, padding: "0 10px" }}
      >
        +
      </button>
      <button
        type="button"
        className="gx-btn gx-btn-secondary"
        disabled={busy}
        onClick={() => call("remove")}
        style={{ marginInlineStart: "auto" }}
      >
        Remove
      </button>
    </div>
  );
}
