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
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} ميجابايت`;
  return `${Math.max(1, Math.round(bytes / 1024))} كيلوبايت`;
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
      setError("الإيصال لازم يكون صورة JPG أو PNG أو WEBP.");
      return;
    }
    if (next.size > MAX_BYTES) {
      setError("حجم الصورة أكبر من ٨ ميجابايت. صوّرها أو ضغطها وارفعها تاني.");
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
      setError(`النسخ ممنوع من المتصفح. الرقم: ${destination.number}`);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!plan) { setError("اختار الخطة الأول."); return; }
    if (!file) { setError("ارفع صورة إيصال التحويل الأول."); return; }
    setBusy(true);
    try {
      const receiptPath = await uploadFile(file, "store-receipt", "الإيصال");
      const response = await fetch("/api/open-store/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id, receiptUrl: receiptPath, reference, transferFrom, transferDate }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "تعذر إرسال الإيصال. جرّب تاني.");
      router.push("/open-store/status");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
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
            <span className="pay-num" aria-hidden="true">٢</span>
            <h2 id="pay-plan-title">اختار الخطة</h2>
            <span>السعر نهائي بالجنيه، ومفيش رسوم على التحويل.</span>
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
                    {saving > 0 ? <span className="pay-plan-badge">توفير {saving}%</span> : null}
                  </span>
                  <span className="pay-plan-price">
                    {formatMoney(entry.price)}
                  </span>
                  <span className="pay-plan-meta">
                    {entry.months === 12 ? "١٢ شهر" : `${entry.months} شهر`} · {formatMoney(perMonth)} في الشهر
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        {!plan ? (
          <div className="gx-alert gx-alert-warn">
            اختار الخطة الأول، وبعدها هيظهرلك رقم التحويل والمبلغ اللي تحوّله بالظبط.
          </div>
        ) : null}

        {plan ? (
        <section className="gx-card pay-block" aria-labelledby="pay-transfer-title">
          <div className="pay-block-head">
            <span className="pay-num" aria-hidden="true">٣</span>
            <h2 id="pay-transfer-title">حوّل المبلغ</h2>
            <span>من أي تطبيق محفظة أو إنستاباي، على الرقم اللي تحت.</span>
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
                {copied ? <><Icon name="check" size={16} /> تم نسخ الرقم</> : "نسخ الرقم"}
              </button>
              <div className="pay-amount">
                <span>المبلغ المطلوب</span>
                <strong>{plan ? formatMoney(plan.price) : "—"}</strong>
              </div>
            </div>
            <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
              حوّل <strong>{plan ? formatMoney(plan.price) : "المبلغ"}</strong> بالظبط. مبلغ أقل بيأخّر التفعيل لحد ما نتفق،
              ومبلغ أكبر مش بيتحوّل رصيد.
            </p>
          </div>
          <div className="pay-details-grid">
            <div className="pay-field">
              <label htmlFor="pay-transfer-date">تاريخ التحويل</label>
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
              <label htmlFor="pay-transfer-from">الرقم اللي حوّلت منه (اختياري)</label>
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
              <small>بنسجّل بيه التحويل بسرعة أكبر.</small>
            </div>
          </div>
          <div className="pay-field">
            <label htmlFor="pay-reference">رقم العملية أو ملاحظة التحويل (اختياري)</label>
            <input
              id="pay-reference"
              className="gx-input"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="مثال: 883412"
              maxLength={60}
            />
            <small>لو عندك رقم عملية من المحفظة اكتبه، بيسرّع المراجعة.</small>
          </div>
        </section>
        ) : null}

        {plan ? (
        <section className="gx-card pay-block" aria-labelledby="pay-receipt-title">
          <div className="pay-block-head">
            <span className="pay-num" aria-hidden="true">٤</span>
            <h2 id="pay-receipt-title">ارفع صورة الإيصال</h2>
            <span>صورة من تطبيق المحفظة بعد التحويل، والمبلغ والتاريخ يبانوا فيها.</span>
          </div>

          {file && previewUrl ? (
            <div className="pay-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="معاينة صورة الإيصال" />
              <div className="pay-preview-meta">
                <span className="pay-preview-name">{file.name}</span>
                <span className="pay-preview-size">{fileSize(file.size)} · جاهزة للإرسال</span>
              </div>
              <button type="button" className="gx-btn gx-btn-secondary" style={{ marginInlineStart: "auto" }} onClick={clearFile}>
                تغيير الصورة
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
              <span className="pay-drop-title">اسحب الصورة هنا أو اضغط للاختيار</span>
              <span className="pay-drop-hint">JPG أو PNG أو WEBP، لحد ٨ ميجابايت</span>
            </label>
          )}
        </section>
        ) : null}
      </div>

      <aside className="pay-aside">
        <section className="gx-card pay-sum" aria-labelledby="pay-sum-title">
          <h2 id="pay-sum-title">ملخص الاشتراك</h2>
          <div className="pay-sum-row">
            <span>المتجر</span>
            <strong>{storeName}</strong>
          </div>
          <div className="pay-sum-row">
            <span>الخطة</span>
            <strong>{plan ? plan.name : "—"}</strong>
          </div>
          <div className="pay-sum-row">
            <span>المدة</span>
            <strong>{plan ? (plan.months === 12 ? "١٢ شهر" : `${plan.months} شهر`) : "—"}</strong>
          </div>
          <div className="pay-sum-row">
            <span>طريقة الدفع</span>
            <strong>تحويل على {destination.label}</strong>
          </div>
          <div className="pay-sum-total">
            <span>الإجمالي</span>
            <strong>{plan ? formatMoney(plan.price) : "—"}</strong>
          </div>
        </section>

        <section className="gx-card pay-block" aria-labelledby="pay-next-title">
          <div className="pay-block-head">
            <h2 id="pay-next-title" style={{ fontSize: "var(--text-md)" }}>إيه اللي بعد كده؟</h2>
          </div>
          <ol className="pay-next">
            <li><Icon name="receipt" size={16} /><span><b>نراجع الإيصال.</b> بنطابق المبلغ والرقم اللي حوّلت عليه.</span></li>
            <li><Icon name="store" size={16} /><span><b>نفعّل المتجر.</b> يظهر للعملاء، وتضيف منتجاتك من لوحة المتجر.</span></li>
            <li><Icon name="alert" size={16} /><span><b>لو الإيصال ناقص</b> بنكتبلك السبب هنا، وترفعه تاني من غير ما تدفع زيادة.</span></li>
          </ol>
        </section>

        <div className="pay-submit">
          <button type="submit" className="gx-btn gx-btn-primary gx-btn-block" disabled={busy || !plan || !file}>
            {busy ? "جاري رفع الإيصال…" : "إرسال الإيصال للمراجعة"}
          </button>
          <p className="pay-legal">
            الإرسال مش بيفعّل المتجر. التفعيل بعد ما الإدارة تراجع التحويل.
          </p>
        </div>
      </aside>
    </form>
  );
}
