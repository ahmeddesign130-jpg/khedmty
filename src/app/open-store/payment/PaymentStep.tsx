"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { formatMoney } from "@/lib/pos-time.mjs";
import { uploadFile } from "@/lib/upload-client";

type Plan = { id: string; name: string; price: number; months: number };
type Destination = { label: string; number: string };

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 8 * 1024 * 1024;

function fileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * The form half of the payment screen.
 *
 * Everything the merchant can see before paying is here: which plan, how much,
 * where to send it, and what the receipt will look like once chosen. The money
 * facts come from the rows the server passed in; nothing is typed by the browser
 * into an amount that matters.
 */
export default function PaymentStep({
  plans,
  destination,
  storeName,
}: {
  plans: Plan[];
  destination: Destination;
  storeName: string;
}) {
  const router = useRouter();
  const [planId, setPlanId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [transferFrom, setTransferFrom] = useState("");
  const [transferDate, setTransferDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const plan = plans.find((entry) => entry.id === planId) ?? null;
  // What a month costs on the shortest plan. Every longer plan is compared to it,
  // so the "saving" badge is arithmetic on the rows, not a number typed into the page.
  const monthlyRef = useMemo(() => {
    const shortest = plans.filter((entry) => entry.months === 1)[0];
    if (shortest) return shortest.price;
    if (!plans.length) return 0;
    return Math.min(...plans.map((entry) => entry.price / Math.max(1, entry.months)));
  }, [plans]);

  function chooseFile(next: File | null) {
    setError("");
    if (!next) return;
    if (!ACCEPTED.includes(next.type)) {
      setError("The receipt must be a JPG, PNG or WEBP image.");
      return;
    }
    if (next.size > MAX_BYTES) {
      setError("The image is larger than 8 MB. Take it again or compress it, then upload.");
      return;
    }
    setFile(next);
    setPreviewUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(next);
    });
  }

  function clearFile() {
    setFile(null);
    setPreviewUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    if (inputRef.current) inputRef.current.value = "";
  }

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(destination.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError(`The browser blocked copying. The number: ${destination.number}`);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!plan) { setError("Choose the plan first."); return; }
    if (!file) { setError("Upload the transfer receipt photo first."); return; }
    setBusy(true);
    try {
      const receiptPath = await uploadFile(file, "store-receipt", "Receipt");
      const response = await fetch("/api/open-store/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id, receiptUrl: receiptPath, reference, transferFrom, transferDate }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Could not send the receipt. Try again.");
      router.push("/open-store/status");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something unexpected went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="pay-grid" noValidate>
      <div className="pay-col">
        {error ? <div className="gx-alert gx-alert-error" role="alert">{error}</div> : null}

        <section className="gx-card pay-block" aria-labelledby="pay-plan-title">
          <div className="pay-block-head">
            <span className="pay-num" aria-hidden="true">2</span>
            <h2 id="pay-plan-title">Choose the plan</h2>
            <span>The price is final in Egyptian pounds, with no transfer fees.</span>
          </div>
          <div className="pay-plans">
            {plans.map((entry) => {
              const selected = entry.id === plan?.id;
              const perMonth = Math.round(entry.price / Math.max(1, entry.months));
              const saving = monthlyRef > 0 && entry.months > 1
                ? Math.max(0, Math.round((1 - perMonth / monthlyRef) * 100))
                : 0;
              return (
                <label key={entry.id} className="pay-plan" data-selected={selected}>
                  <input
                    type="radio"
                    name="plan"
                    value={entry.id}
                    checked={selected}
                    onChange={() => setPlanId(entry.id)}
                  />
                  <span className="pay-plan-tick" aria-hidden="true"><Icon name="check" size={16} /></span>
                  <span className="pay-plan-top">
                    <span className="pay-plan-name">{entry.name}</span>
                    {saving > 0 ? <span className="pay-plan-badge">Save {saving}%</span> : null}
                  </span>
                  <span className="pay-plan-price">
                    {formatMoney(entry.price)}
                  </span>
                  <span className="pay-plan-meta">
                    {entry.months === 12 ? "12 months" : `${entry.months} months`} · {formatMoney(perMonth)} a month
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        {!plan ? (
          <div className="gx-alert gx-alert-warn">
            Choose the plan first, then the transfer number and the exact amount appear.
          </div>
        ) : null}

        {plan ? (
        <section className="gx-card pay-block" aria-labelledby="pay-transfer-title">
          <div className="pay-block-head">
            <span className="pay-num" aria-hidden="true">3</span>
            <h2 id="pay-transfer-title">Transfer the amount</h2>
            <span>From any wallet app or InstaPay, to the number below.</span>
          </div>
          <div className="pay-transfer">
            <div className="pay-transfer-row">
              <div>
                <div className="pay-transfer-label">{destination.label}</div>
                <div className="pay-transfer-number">{destination.number}</div>
              </div>
              <button
                type="button"
                className="gx-btn gx-btn-secondary pay-copy"
                data-copied={copied}
                onClick={copyNumber}
              >
                {copied ? <><Icon name="check" size={16} /> Number copied</> : "Copy the number"}
              </button>
              <div className="pay-amount">
                <span>Amount due</span>
                <strong>{plan ? formatMoney(plan.price) : "—"}</strong>
              </div>
            </div>
            <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
              Transfer <strong>{plan ? formatMoney(plan.price) : "Amount"}</strong> exactly. A smaller amount delays activation until we agree,
              and a larger amount does not become credit.
            </p>
          </div>
          <div className="pay-details-grid">
            <div className="pay-field">
              <label htmlFor="pay-transfer-date">Transfer date</label>
              <input
                id="pay-transfer-date"
                className="gx-input"
                type="date"
                value={transferDate}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(event) => setTransferDate(event.target.value)}
                required
              />
            </div>
            <div className="pay-field">
              <label htmlFor="pay-transfer-from">The number you transferred from (optional)</label>
              <input
                id="pay-transfer-from"
                className="gx-input"
                value={transferFrom}
                onChange={(event) => setTransferFrom(event.target.value)}
                placeholder="01xxxxxxxxx"
                inputMode="numeric"
                dir="ltr"
                maxLength={11}
              />
              <small>It helps us record the transfer faster.</small>
            </div>
          </div>
          <div className="pay-field">
            <label htmlFor="pay-reference">Reference number or transfer note (optional)</label>
            <input
              id="pay-reference"
              className="gx-input"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="For example: 883412"
              maxLength={60}
            />
            <small>If the wallet gave you a reference number, enter it; it speeds up the review.</small>
          </div>
        </section>
        ) : null}

        {plan ? (
        <section className="gx-card pay-block" aria-labelledby="pay-receipt-title">
          <div className="pay-block-head">
            <span className="pay-num" aria-hidden="true">4</span>
            <h2 id="pay-receipt-title">Upload the receipt photo</h2>
            <span>A screenshot from the wallet app after the transfer, with the amount and date visible.</span>
          </div>

          {file && previewUrl ? (
            <div className="pay-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="Receipt preview" />
              <div className="pay-preview-meta">
                <span className="pay-preview-name">{file.name}</span>
                <span className="pay-preview-size">{fileSize(file.size)} · ready to send</span>
              </div>
              <button type="button" className="gx-btn gx-btn-secondary" style={{ marginInlineStart: "auto" }} onClick={clearFile}>
                Change the image
              </button>
            </div>
          ) : (
            <label
              className="pay-drop"
              data-drag={drag}
              onDragOver={(event) => { event.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDrag(false);
                chooseFile(event.dataTransfer.files?.[0] ?? null);
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
              />
              <Icon name="receipt" size={32} />
              <span className="pay-drop-title">Drag the image here or tap to choose</span>
              <span className="pay-drop-hint">JPG, PNG or WEBP, up to 8 MB</span>
            </label>
          )}
        </section>
        ) : null}
      </div>

      <aside className="pay-aside">
        <section className="gx-card pay-sum" aria-labelledby="pay-sum-title">
          <h2 id="pay-sum-title">Subscription summary</h2>
          <div className="pay-sum-row">
            <span>Store</span>
            <strong>{storeName}</strong>
          </div>
          <div className="pay-sum-row">
            <span>Plan</span>
            <strong>{plan ? plan.name : "—"}</strong>
          </div>
          <div className="pay-sum-row">
            <span>Duration</span>
            <strong>{plan ? (plan.months === 12 ? "12 months" : `${plan.months} months`) : "—"}</strong>
          </div>
          <div className="pay-sum-row">
            <span>Payment method</span>
            <strong>Transfer to {destination.label}</strong>
          </div>
          <div className="pay-sum-total">
            <span>Total</span>
            <strong>{plan ? formatMoney(plan.price) : "—"}</strong>
          </div>
        </section>

        <section className="gx-card pay-block" aria-labelledby="pay-next-title">
          <div className="pay-block-head">
            <h2 id="pay-next-title" style={{ fontSize: "var(--text-md)" }}>What happens next?</h2>
          </div>
          <ol className="pay-next">
            <li><Icon name="receipt" size={16} /><span><b>We review the receipt.</b> We match the amount and the number you transferred to.</span></li>
            <li><Icon name="store" size={16} /><span><b>We activate the store.</b> It appears to customers, and you add your products from the store dashboard.</span></li>
            <li><Icon name="alert" size={16} /><span><b>If the receipt is incomplete</b> We write the reason here, and you upload it again without paying again.</span></li>
          </ol>
        </section>

        <div className="pay-submit">
          <button type="submit" className="gx-btn gx-btn-primary gx-btn-block" disabled={busy || !plan || !file}>
            {busy ? "Uploading the receipt..." : "Send the receipt for review"}
          </button>
          <p className="pay-legal">
            Sending does not activate the store. Activation comes after the team reviews the transfer.
          </p>
        </div>
      </aside>
    </form>
  );
}
