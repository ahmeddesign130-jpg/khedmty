"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * One button that puts a product in the cart.
 *
 * It posts the product id and the quantity to the cart's own route and then
 * refreshes, so the header count and the cart page read the same cookie the
 * server just wrote. It never sends a price.
 */
export function AddToCart({
  productId,
  price,
  name,
  label = "Add to cart",
  className = "gx-btn gx-btn-primary",
  disabled = false,
}: {
  productId: string;
  price?: number;
  name?: string;
  label?: string;
  className?: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function add() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add", productId, quantity: 1, seenPrice: price, seenName: name }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not add to the cart.");
      setDone(true);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add to the cart.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span style={{ display: "grid", gap: 4 }}>
      <button type="button" className={className} onClick={add} disabled={busy || disabled}>
        {busy ? "Adding..." : done ? "In the cart ✓" : label}
      </button>
      {error ? (
        <span role="alert" style={{ color: "var(--danger, #b91c1c)", fontSize: "var(--text-xs)" }}>
          {error}
        </span>
      ) : null}
    </span>
  );
}
