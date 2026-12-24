"use client";

import { useState } from "react";
import { NetworkLogo, type NetworkCode } from "@/components/network-logo";
import type { PaymentMethod, PaymentMethodCode } from "@/lib/payment-methods";

/**
 * The payment method, chosen before the order is placed.
 *
 * Each method shows the brand's own logo. A method without credentials is shown
 * with the reason it cannot be picked, greyed, so nobody meets a dead option at
 * the last step. Once one is chosen, its logo is shown on its own above the list.
 */
const LOGO: Record<PaymentMethodCode, NetworkCode | null> = {
  CASH: null,
  CARD: null,
  INSTAPAY: "INSTAPAY",
  VODAFONE_CASH: "VODAFONE_CASH",
  ORANGE_CASH: "ORANGE_CASH",
  ETISALAT_CASH: "ETISALAT_CASH",
  WE_PAY: "WE_PAY",
};

export default function PaymentMethodPicker({ methods }: { methods: PaymentMethod[] }) {
  const firstEnabled = methods.find((method) => method.enabled)?.code ?? "CASH";
  const [chosen, setChosen] = useState<PaymentMethodCode>(firstEnabled);
  const selected = methods.find((method) => method.code === chosen) ?? methods[0];
  const selectedLogo = selected ? LOGO[selected.code] : null;

  return (
    <div style={{ display: "grid", gap: "var(--s-2)" }}>
      <span style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>How would you like to pay?</span>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 12px",
          borderRadius: 12,
          border: "1px solid var(--line-soft)",
          background: "var(--surface-muted, #f8fafc)",
        }}
      >
        {selectedLogo ? (
          <NetworkLogo code={selectedLogo} size={34} />
        ) : (
          <span aria-hidden="true" style={{ fontSize: 22 }}>
            {selected?.code === "CARD" ? "💳" : "💵"}
          </span>
        )}
        <div>
          <div style={{ fontWeight: 800, fontSize: "var(--text-sm)" }}>{selected?.label}</div>
          <div style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
            {selected?.code === "CASH"
              ? "You pay the store when the order arrives."
              : "You pay online once the store confirms the delivery price."}
          </div>
        </div>
      </div>

      <div role="radiogroup" aria-label="Payment method" style={{ display: "grid", gap: 6 }}>
        {methods.map((method) => {
          const logo = LOGO[method.code];
          const isChosen = method.code === chosen;
          return (
            <label
              key={method.code}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 10px",
                borderRadius: 10,
                border: `1px solid ${isChosen ? "var(--brand, #f59e0b)" : "var(--line-soft)"}`,
                opacity: method.enabled ? 1 : 0.55,
                cursor: method.enabled ? "pointer" : "not-allowed",
              }}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={method.code}
                checked={isChosen}
                disabled={!method.enabled}
                onChange={() => setChosen(method.code)}
                style={{ accentColor: "var(--brand, #f59e0b)" }}
              />
              {logo ? (
                <NetworkLogo code={logo} size={24} />
              ) : (
                <span aria-hidden="true">{method.code === "CARD" ? "💳" : "💵"}</span>
              )}
              <span style={{ fontSize: "var(--text-sm)", fontWeight: isChosen ? 800 : 600 }}>{method.label}</span>
              {!method.enabled ? (
                <span style={{ marginInlineStart: "auto", color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
                  {method.reason}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </div>
  );
}
