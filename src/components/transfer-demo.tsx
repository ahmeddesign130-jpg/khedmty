"use client";

import { useState } from "react";

type DemoStep = "decision" | "upload" | "cancelled" | "attached";

export function TransferDemo() {
  const [step, setStep] = useState<DemoStep>("decision");
  const [swipe, setSwipe] = useState(0);
  const [sound, setSound] = useState(true);
  const [receipt, setReceipt] = useState<File | null>(null);

  async function playTone(kind: "tap" | "done" = "tap", force = false) {
    if ((!sound && !force) || typeof window === "undefined") return;
    let context: AudioContext | undefined;
    try {
      context = new window.AudioContext();
      if (context.state === "suspended") await context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = kind === "done" ? 760 : 480;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.04, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.16);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.17);
      oscillator.onended = () => void context?.close();
    } catch {
      void context?.close();
    }
  }

  function handleSwipe(value: number) {
    setSwipe(value);
    if (value <= -88) {
      setStep("upload");
      void playTone("done");
    } else if (value >= 88) {
      setStep("cancelled");
      void playTone("tap");
    }
  }

  function restart() {
    setReceipt(null);
    setSwipe(0);
    setStep("decision");
    void playTone("tap");
  }

  return (
    <section aria-labelledby="transfer-demo-title" className="transfer-demo rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_12px_32px_rgba(20,33,61,.08)] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-orange-600">تجربة توضيحية</p>
          <h2 id="transfer-demo-title" className="mt-1 text-lg font-bold text-[#14213d]">جرّب خطوات الدفع</h2>
        </div>
        <button type="button" onClick={() => { if (!sound) void playTone("tap", true); setSound((current) => !current); }} aria-pressed={sound} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-orange-300">
          {sound ? "🔊 الصوت يعمل" : "🔇 الصوت مغلق"}
        </button>
      </div>

      {step === "decision" && (
        <div className="mt-5">
          <div className="rounded-xl border border-slate-200 bg-[#f7f8fb] p-4">
            <div className="flex items-center justify-between text-xs text-slate-600"><span>طلب تحويل تجريبي</span><span className="font-semibold text-[#14213d]">قيد المراجعة</span></div>
            <div className="mt-4 flex items-end justify-between"><span className="text-sm text-slate-600">المبلغ المطلوب</span><strong className="text-2xl font-bold text-[#14213d]">500 <small className="text-sm font-medium">جنيه</small></strong></div>
            <div className="mt-3 border-t border-slate-200 pt-3 text-xs leading-6 text-slate-600">راجع تفاصيل العملية قبل الاختيار. السحب للشمال للمتابعة، ولليمين للإلغاء.</div>
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold">
              <span className="text-emerald-700">← اسحب للشمال للدفع</span>
              <span className="text-rose-700">إلغاء اسحب لليمين →</span>
            </div>
            <div className="transfer-swipe-wrap rounded-xl border border-slate-200 bg-[#f1f3f7] px-3 py-3">
              <input aria-label="اسحب لليسار للدفع أو لليمين للإلغاء" className="transfer-swipe" type="range" min="-100" max="100" step="1" value={swipe} onChange={(event) => handleSwipe(Number(event.target.value))} />
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-500">حرّك السهم حتى نهاية الاتجاه المطلوب</p>
          </div>
        </div>
      )}

      {step === "upload" && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-emerald-800"><span className="text-xl">✓</span><h3 className="text-base font-bold">تم اختيار الدفع</h3></div>
          <p className="mt-2 text-sm leading-6 text-slate-700">الخطوة التالية: أرفق صورة إيصال التحويل لمراجعتها.</p>
          <label className="mt-4 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-white px-3 py-4 text-center">
            <span className="text-2xl">📷</span>
            <span className="mt-2 text-sm font-semibold text-[#14213d]">{receipt ? receipt.name : "اضغط لاختيار صورة الإيصال"}</span>
            <span className="mt-1 text-xs text-slate-500">JPG أو PNG أو WEBP</span>
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setReceipt(event.target.files?.[0] ?? null)} />
          </label>
          <button type="button" disabled={!receipt} onClick={() => { setStep("attached"); void playTone("done"); }} className="mt-3 min-h-11 w-full rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300">تأكيد إرفاق الصورة</button>
          <button type="button" onClick={restart} className="mt-2 w-full rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-white">رجوع</button>
          <p className="mt-2 text-[10px] leading-5 text-slate-500">هذه محاكاة للواجهة فقط؛ اختيار الصورة هنا لا يرسلها إلى خادم ولا ينفّذ تحويلًا حقيقيًا.</p>
        </div>
      )}

      {step === "attached" && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
          <span className="text-3xl">✓</span>
          <h3 className="mt-2 text-base font-bold text-emerald-800">تم اختيار صورة الإيصال</h3>
          <p className="mt-2 text-sm text-slate-700">{receipt?.name}</p>
          <p className="mt-2 text-xs text-slate-600">في العملية الفعلية، تُرسل الصورة للمراجعة ولا يُعد الإيصال وحده تأكيدًا لوصول الأموال.</p>
          <button type="button" onClick={restart} className="mt-4 min-h-10 rounded-lg bg-[#14213d] px-5 text-sm font-semibold text-white">إعادة التجربة</button>
        </div>
      )}

      {step === "cancelled" && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-5 text-center">
          <span className="text-3xl">↩</span>
          <h3 className="mt-2 text-base font-bold text-rose-800">تم إلغاء العملية</h3>
          <p className="mt-2 text-sm text-slate-700">لم يتم الانتقال إلى خطوة إرفاق الإيصال.</p>
          <button type="button" onClick={restart} className="mt-4 min-h-10 rounded-lg bg-[#14213d] px-5 text-sm font-semibold text-white">إعادة المحاولة</button>
        </div>
      )}
    </section>
  );
}
