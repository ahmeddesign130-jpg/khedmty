"use client";

import { useState, useTransition } from "react";
import { recordCounterSale } from "./actions";
import type { CounterSaleLine } from "./types";

type Product = { id: string; name: string; price: number; unit: string };

/**
 * The basket at the counter: tap a product, set the quantity, take the cash.
 * It sends product ids and quantities only; the price and the total come back
 * from the server, which reads them from the store's own rows.
 */
export function TillBasket({ products }: { products: Product[] }) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  const lines: CounterSaleLine[] = Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([productId, quantity]) => ({ productId, quantity }));
  const total = products.reduce((sum, product) => sum + product.price * (quantities[product.id] || 0), 0);

  const change = (id: string, delta: number) =>
    setQuantities((current) => {
      const next = Math.max(0, (current[id] || 0) + delta);
      return { ...current, [id]: next };
    });

  if (products.length === 0) {
    return <p style={{ color: "var(--ink-muted)", padding: "var(--s-3)" }}>Add a product first, then it appears here to sell.</p>;
  }

  return (
    <div style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
      {products.map((product) => (
        <div key={product.id} style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", flexWrap: "wrap" }}>
          <strong style={{ minWidth: 160 }}>{product.name}</strong>
          <span>{product.price} EGP</span>
          <span style={{ color: "var(--ink-muted)" }}>{product.unit}</span>
          <span style={{ marginInlineStart: "auto", display: "flex", gap: 6, alignItems: "center" }}>
            <button type="button" className="gx-btn" onClick={() => change(product.id, -1)} aria-label={`One less ${product.name}`}>−</button>
            <strong style={{ minWidth: 24, textAlign: "center" }}>{quantities[product.id] || 0}</strong>
            <button type="button" className="gx-btn" onClick={() => change(product.id, 1)} aria-label={`One more ${product.name}`}>+</button>
          </span>
        </div>
      ))}
      <div style={{ display: "flex", gap: "var(--s-2)", alignItems: "center", borderTop: "1px solid var(--line, #eee)", paddingTop: "var(--s-2)", flexWrap: "wrap" }}>
        <strong>Total {total} EGP</strong>
        <button
          type="button"
          className="gx-btn gx-btn-primary"
          style={{ marginInlineStart: "auto" }}
          disabled={pending || lines.length === 0}
          onClick={() =>
            start(async () => {
              const answer = await recordCounterSale(lines);
              setResult(answer);
              if (answer.ok) setQuantities({});
            })
          }
        >
          {pending ? "Recording…" : "Record the sale, paid in cash"}
        </button>
      </div>
      {result ? (
        <p role="status" style={{ color: result.ok ? "#0f5132" : "#b42318", fontWeight: 700 }}>{result.message}</p>
      ) : null}
    </div>
  );
}
