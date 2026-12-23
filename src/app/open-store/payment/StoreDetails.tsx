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
      if (!response.ok) throw new Error(data.message || "تعذر حفظ بيانات المتجر.");
      setSaved(true);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="gx-card pay-block" aria-labelledby="pay-details-title">
      <div className="pay-block-head">
        <span className="pay-num" aria-hidden="true">١</span>
        <h2 id="pay-details-title">بيانات متجرك</h2>
        <span>دي الحاجات اللي العملاء هيشوفوها. راجعها قبل ما تدفع.</span>
      </div>

      {error ? <div className="gx-alert gx-alert-error" role="alert">{error}</div> : null}
      {saved ? <div className="gx-alert gx-alert-ok">تم حفظ بيانات المتجر.</div> : null}

      <div className="pay-details-grid">
        <div className="pay-field">
          <label htmlFor="pay-store-name">اسم المتجر</label>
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
          <label htmlFor="pay-store-whatsapp">رقم واتساب يظهر للعملاء</label>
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
          <small>العميل بيكلّمك منه على واتساب من صفحة المتجر والمنتج.</small>
        </div>
        <div className="pay-field" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="pay-store-address">عنوان المكان اللي بتبيع منه</label>
          <input
            id="pay-store-address"
            className="gx-input"
            value={values.address}
            onChange={(event) => setValues((old) => ({ ...old, address: event.target.value }))}
            placeholder="الشارع والمنطقة والمدينة"
            maxLength={200}
            required
          />
        </div>
      </div>

      <div className="pay-login">
        <Icon name="users" size={16} />
        <span>
          حساب الدخول بتاعك (هتدخل بيه وتضيف المنتجات): <strong dir="ltr">{loginEmail}</strong>
        </span>
        <a className="gx-link" href="/settings" style={{ marginInlineStart: "auto" }}>تغيير كلمة المرور</a>
      </div>

      <div>
        <button type="submit" className="gx-btn gx-btn-secondary" disabled={busy || !dirty}>
          {busy ? "جاري الحفظ…" : dirty ? "حفظ بيانات المتجر" : "البيانات محفوظة"}
        </button>
      </div>
    </form>
  );
}
