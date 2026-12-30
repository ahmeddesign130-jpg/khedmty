"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { uploadFile } from "@/lib/upload-client";

/**
 * A person's own identity documents.
 *
 * Three photos: the national ID's two sides and a selfie. The selfie exists so an
 * admin can put it beside the ID and say whether it is the same person — by eye,
 * not by a machine, and the copy says so rather than implying more.
 *
 * The words follow the language the site is being read in. This form used to be
 * Arabic only, so an English reader met an Arabic form in the middle of an
 * English page.
 */
const COPY = {
  verified: {
    en: "Your identity is verified. Uploading new photos sends it back to review from the start.",
    ar: "هويتك متحقق منها. لو رفعت صور جديدة، الهوية ترجع للمراجعة من الأول.",
  },
  submitted: {
    en: "Your photos are uploaded and waiting for the team to review them. You can replace them if something is wrong.",
    ar: "صورك اترفعت ومستنية مراجعة الفريق. تقدر تستبدلها لو فيها غلط.",
  },
  empty: {
    en: "Upload a photo of your ID (front and back) and a selfie. Only the team sees the photos, and every time one is opened it is written to the log.",
    ar: "ارفع صورة بطاقتك (الوجه والظهر) وصورة سيلفي. الصور بتشوفها الإدارة بس، وكل مرة حد يفتحها بتتسجل.",
  },
  front: { en: "Front of the ID", ar: "وجه البطاقة" },
  back: { en: "Back of the ID", ar: "ظهر البطاقة" },
  selfie: { en: "A selfie", ar: "صورة سيلفي" },
  submit: { en: "Upload the identity photos", ar: "ارفع صور الهوية" },
  busy: { en: "Uploading…", ar: "جاري الرفع..." },
  done: { en: "Uploaded, and waiting for review.", ar: "تم الرفع، ومستنية المراجعة." },
  missing: {
    en: "All three photos are needed: the front of the ID, the back, and a selfie.",
    ar: "الثلاث صور مطلوبة: وجه البطاقة وظهرها وصورة سيلفي.",
  },
  saveFailed: { en: "The photos could not be saved.", ar: "تعذر حفظ الصور." },
} as const;

export function PersonIdentityForm({ submitted, verified, locale = "en" }: { submitted: boolean; verified: boolean; locale?: "ar" | "en" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const t = (value: { en: string; ar: string }) => (locale === "ar" ? value.ar : value.en);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const front = data.get("front") as File | null;
    const back = data.get("back") as File | null;
    const selfie = data.get("selfie") as File | null;
    if (!front?.size || !back?.size || !selfie?.size) {
      setError(t(COPY.missing));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const [frontPath, backPath, selfiePath] = await Promise.all([
        uploadFile(front, "person-id", t(COPY.front), { side: "front" }),
        uploadFile(back, "person-id", t(COPY.back), { side: "back" }),
        uploadFile(selfie, "person-id", t(COPY.selfie), { side: "selfie" }),
      ]);
      const response = await fetch("/api/account/identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frontPath, backPath, selfiePath }),
      });
      const result = await response.json().catch(() => ({}));
      // The API answers in Arabic; an English reader gets the plain sentence
      // rather than a reason they cannot read.
      if (!response.ok) throw new Error(locale === "ar" && result.message ? result.message : t(COPY.saveFailed));
      setDone(true);
      form.reset();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : t(COPY.saveFailed));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: "var(--s-2)" }}>
      <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
        {verified ? t(COPY.verified) : submitted ? t(COPY.submitted) : t(COPY.empty)}
      </p>
      <label style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
        {t(COPY.front)}
        <input type="file" name="front" accept="image/jpeg,image/png,image/webp" required className="gx-input" style={{ marginTop: 6 }} />
      </label>
      <label style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
        {t(COPY.back)}
        <input type="file" name="back" accept="image/jpeg,image/png,image/webp" required className="gx-input" style={{ marginTop: 6 }} />
      </label>
      <label style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
        {t(COPY.selfie)}
        <input type="file" name="selfie" accept="image/jpeg,image/png,image/webp" required className="gx-input" style={{ marginTop: 6 }} />
      </label>
      <div>
        <button type="submit" className="gx-btn gx-btn-primary" disabled={busy}>
          {busy ? t(COPY.busy) : t(COPY.submit)}
        </button>
      </div>
      {error ? <p style={{ color: "#b42318", fontSize: "var(--text-sm)", fontWeight: 700 }}>{error}</p> : null}
      {done ? <p style={{ color: "#0f5132", fontSize: "var(--text-sm)", fontWeight: 700 }}>{t(COPY.done)}</p> : null}
    </form>
  );
}
