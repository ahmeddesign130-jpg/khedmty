"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icon";

/**
 * The store's own facts, shown while it pays.
 *
 * The name, the WhatsApp number customers will see and the address the shop
 * sells from are editable here, because this is the screen a merchant is on when
 * he is thinking about his shop. The login is shown, not editable: an account's
 * email and password change from the account's own screens.
 */
export default function StoreDetails({
  name,
  whatsapp,
  address,
  loginEmail,
}: {
  name: string;
  whatsapp: string;
  address: string;
  loginEmail: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState({ name, whatsapp, address });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const dirty =
    values.name !== name || values.whatsapp !== whatsapp || values.address !== address;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    setBusy(true);
    try {
      const response = await fetch("/api/open-store/details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not save the store details.");
      setSaved(true);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something unexpected went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="gx-card pay-block" aria-labelledby="pay-details-title">
      <div className="pay-block-head">
        <span className="pay-num" aria-hidden="true">1</span>
        <h2 id="pay-details-title">Your store details</h2>
        <span>This is what customers see. Review it before you pay.</span>
      </div>

      {error ? <div className="gx-alert gx-alert-error" role="alert">{error}</div> : null}
      {saved ? <div className="gx-alert gx-alert-ok">Store details saved.</div> : null}

      <div className="pay-details-grid">
        <div className="pay-field">
          <label htmlFor="pay-store-name">Store name</label>
          <input
            id="pay-store-name"
            className="gx-input"
            value={values.name}
            onChange={(event) => setValues((old) => ({ ...old, name: event.target.value }))}
            maxLength={60}
            required
          />
        </div>
        <div className="pay-field">
          <label htmlFor="pay-store-whatsapp">WhatsApp number shown to customers</label>
          <input
            id="pay-store-whatsapp"
            className="gx-input"
            value={values.whatsapp}
            onChange={(event) => setValues((old) => ({ ...old, whatsapp: event.target.value }))}
            placeholder="01xxxxxxxxx"
            inputMode="numeric"
            dir="ltr"
            maxLength={11}
          />
          <small>Customers reach you on WhatsApp from the store and product pages.</small>
        </div>
        <div className="pay-field" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="pay-store-address">The address you sell from</label>
          <input
            id="pay-store-address"
            className="gx-input"
            value={values.address}
            onChange={(event) => setValues((old) => ({ ...old, address: event.target.value }))}
            placeholder="Street, area and city"
            maxLength={200}
            required
          />
        </div>
      </div>

      <div className="pay-login">
        <Icon name="users" size={16} />
        <span>
          Your sign-in account (you use it to add products): <strong dir="ltr">{loginEmail}</strong>
        </span>
        <a className="gx-link" href="/settings" style={{ marginInlineStart: "auto" }}>Change password</a>
      </div>

      <div>
        <button type="submit" className="gx-btn gx-btn-secondary" disabled={busy || !dirty}>
          {busy ? "Saving..." : dirty ? "Save the store details" : "Details saved"}
        </button>
      </div>
    </form>
  );
}
