"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { uploadFile } from "@/lib/upload-client";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/**
 * The store's own details, once the money is settled.
 *
 * The two ID photos are still part of opening a shop, exactly as before: the
 * difference is that they arrive after the transfer is approved, with the name,
 * the WhatsApp number and the address the customers will see.
 */
export default function StoreForm() {
  const router = useRouter();
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  const [logo, setLogo] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function check(file: File | null, label: string) {
    if (!file) return `${label} is required.`;
    if (!ACCEPTED.includes(file.type)) return `${label} must be JPG, PNG or WEBP.`;
    if (file.size > 8 * 1024 * 1024) return `${label} is larger than 8 MB.`;
    return "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    for (const [file, label] of [[idFront, "ID card, front"], [idBack, "ID card, back"]] as const) {
      const problem = check(file, label);
      if (problem) { setError(problem); return; }
    }
    setBusy(true);
    try {
      const [frontPath, backPath] = await Promise.all([
        uploadFile(idFront as File, "store-id-front", "ID card photo"),
        uploadFile(idBack as File, "store-id-back", "ID card photo"),
      ]);
      let logoUrl = "";
      if (logo) {
        const problem = check(logo, "Logo");
        if (problem) throw new Error(problem);
        logoUrl = await uploadFile(logo, "store-logo", "Logo");
      }
      const response = await fetch("/api/open-store/create-store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          whatsapp: form.get("whatsapp"),
          address: form.get("address"),
          city: form.get("city"),
          description: form.get("description"),
          idFrontPath: frontPath,
          idBackPath: backPath,
          logoUrl,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not create the store.");
      router.push("/open-store/status");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something unexpected went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="gx-card pay-block" style={{ maxWidth: 720 }} noValidate>
      {error ? <div className="gx-alert gx-alert-error" role="alert">{error}</div> : null}

      <div className="pay-block-head">
        <span className="pay-num" aria-hidden="true">1</span>
        <h2>Store details</h2>
        <span>This is what customers see on the site.</span>
      </div>

      <div className="pay-details-grid">
        <div className="pay-field">
          <label htmlFor="store-name">Store name</label>
          <input id="store-name" name="name" className="gx-input" required minLength={2} maxLength={60} placeholder="For example: Al Nour Grocery" />
        </div>
        <div className="pay-field">
          <label htmlFor="store-whatsapp">WhatsApp number shown to customers</label>
          <input id="store-whatsapp" name="whatsapp" className="gx-input" required inputMode="numeric" pattern="01[0-9]{9}" maxLength={11} placeholder="01xxxxxxxxx" dir="ltr" />
          <small>Customers reach you on WhatsApp from the store and product pages.</small>
        </div>
        <div className="pay-field" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="store-address">The address you sell from</label>
          <input id="store-address" name="address" className="gx-input" required minLength={6} maxLength={200} placeholder="Street, area and building number" />
        </div>
        <div className="pay-field">
          <label htmlFor="store-city">City</label>
          <input id="store-city" name="city" className="gx-input" maxLength={40} placeholder="Ismailia" />
        </div>
        <div className="pay-field">
          <label htmlFor="store-desc">Short description (optional)</label>
          <input id="store-desc" name="description" className="gx-input" maxLength={400} placeholder="What do you sell?" />
        </div>
      </div>

      <div className="pay-block-head" style={{ marginTop: "var(--s-2)" }}>
        <span className="pay-num" aria-hidden="true">2</span>
        <h2>ID card photos</h2>
        <span>Required before the store opens, and only the team sees them.</span>
      </div>
      <div className="pay-details-grid">
        <div className="pay-field">
          <label htmlFor="id-front">ID card, front</label>
          <input id="id-front" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setIdFront(event.target.files?.[0] ?? null)} />
        </div>
        <div className="pay-field">
          <label htmlFor="id-back">ID card, back</label>
          <input id="id-back" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setIdBack(event.target.files?.[0] ?? null)} />
        </div>
        <div className="pay-field">
          <label htmlFor="store-logo">Store logo (optional)</label>
          <input id="store-logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setLogo(event.target.files?.[0] ?? null)} />
        </div>
      </div>

      <button type="submit" className="gx-btn gx-btn-primary" disabled={busy} style={{ minHeight: 46 }}>
        {busy ? "Opening the store..." : "Open the store"}
      </button>
      <p className="pay-legal" style={{ textAlign: "start" }}>
        As soon as you save, the store appears to customers and the subscription you paid starts.
      </p>
    </form>
  );
}
