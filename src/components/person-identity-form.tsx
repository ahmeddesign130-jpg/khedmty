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
 */
export function PersonIdentityForm({ submitted, verified }: { submitted: boolean; verified: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const front = data.get("front") as File | null;
    const back = data.get("back") as File | null;
    const selfie = data.get("selfie") as File | null;
    if (!front?.size || !back?.size || !selfie?.size) {
      setError("الثلاث صور مطلوبة: وجه البطاقة وظهرها وصورة سيلفي.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const [frontPath, backPath, selfiePath] = await Promise.all([
        uploadFile(front, "person-id", "وجه البطاقة", { side: "front" }),
        uploadFile(back, "person-id", "ظهر البطاقة", { side: "back" }),
        uploadFile(selfie, "person-id", "الصورة الشخصية", { side: "selfie" }),
      ]);
      const response = await fetch("/api/account/identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frontPath, backPath, selfiePath }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "تعذر حفظ الصور.");
      setDone(true);
      form.reset();
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر رفع الصور.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: "var(--s-2)" }}>
      <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
        {verified
          ? "هويتك متحقق منها. لو رفعت صور جديدة، الهوية ترجع للمراجعة من الأول."
          : submitted
            ? "صورك اترفعت ومستنية مراجعة الفريق. تقدر تستبدلها لو فيها غلط."
            : "ارفع صورة بطاقتك (الوجه والظهر) وصورة سيلفي. الصور بتشوفها الإدارة بس، وكل مرة حد يفتحها بتتسجل."}
      </p>
      <label style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
        وجه البطاقة
        <input type="file" name="front" accept="image/jpeg,image/png,image/webp" required className="gx-input" style={{ marginTop: 6 }} />
      </label>
      <label style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
        ظهر البطاقة
        <input type="file" name="back" accept="image/jpeg,image/png,image/webp" required className="gx-input" style={{ marginTop: 6 }} />
      </label>
      <label style={{ fontSize: "var(--text-sm)", fontWeight: 700 }}>
        صورة سيلفي
        <input type="file" name="selfie" accept="image/jpeg,image/png,image/webp" required className="gx-input" style={{ marginTop: 6 }} />
      </label>
      <div>
        <button type="submit" className="gx-btn gx-btn-primary" disabled={busy}>
          {busy ? "جاري الرفع..." : "ارفع صور الهوية"}
        </button>
      </div>
      {error ? <p style={{ color: "#b42318", fontSize: "var(--text-sm)", fontWeight: 700 }}>{error}</p> : null}
      {done ? <p style={{ color: "#0f5132", fontSize: "var(--text-sm)", fontWeight: 700 }}>تم الرفع، ومستنية المراجعة.</p> : null}
    </form>
  );
}
