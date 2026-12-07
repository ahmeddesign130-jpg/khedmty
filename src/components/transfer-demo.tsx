"use client";

import { useState } from "react";

const stages = [
  { title: "تحديد تفاصيل العملية", detail: "اختيار المبلغ والطرف وطريقة الدفع" },
  { title: "مراجعة العمولة", detail: "البائع يحدد العمولة، والعميل يوافق قبل المتابعة" },
  { title: "إرسال طلب الوساطة", detail: "تُرسل التفاصيل للمراجعة وفق قواعد المنصة" },
  { title: "انتظار التأكيد", detail: "لا تُعتبر العملية مكتملة إلا بتأكيد مزود الدفع" },
];

export function TransferDemo() {
  const [step, setStep] = useState(0);
  const [sound, setSound] = useState(false);

  function playTone(kind: "tap" | "done" = "tap") {
    if (!sound || typeof window === "undefined") return;
    try {
      const AudioContextClass = window.AudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = kind === "done" ? 740 : 440;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.13);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.14);
      oscillator.onended = () => void context.close();
    } catch {
      // Audio is optional; the interface remains fully usable when unavailable.
    }
  }

  function advance() {
    const next = Math.min(step + 1, stages.length - 1);
    setStep(next);
    playTone(next === stages.length - 1 ? "done" : "tap");
  }

  function toggleSound() {
    setSound((current) => !current);
  }

  return (
    <section aria-labelledby="transfer-demo-title" className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_18px_55px_rgba(20,33,61,.09)] sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wide text-orange-600">رحلة الوساطة المالية</p>
          <h2 id="transfer-demo-title" className="mt-1 text-xl font-black text-[#14213d]">كل خطوة واضحة قدامك</h2>
        </div>
        <button type="button" onClick={toggleSound} aria-pressed={sound} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-orange-300 hover:text-orange-700">
          {sound ? "🔊 الصوت يعمل" : "🔇 تشغيل الصوت"}
        </button>
      </div>

      <div className="mt-6 rounded-2xl bg-[#f7f8fb] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-500">
          <span>تجربة توضيحية</span>
          <span>{String(step + 1).padStart(2, "0")} / 04</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-gradient-to-l from-orange-400 to-orange-600 transition-all duration-500" style={{ width: ((step + 1) / stages.length) * 100 + "%" }} />
        </div>

        <div className="relative mt-7 flex items-center justify-between gap-2">
          {stages.map((stage, index) => (
            <div key={stage.title} className="flex flex-1 flex-col items-center text-center">
              <div className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-black transition-all duration-300 ${index <= step ? "border-orange-500 bg-orange-500 text-white shadow-md shadow-orange-500/20" : "border-slate-300 bg-white text-slate-400"}`}>
                {index < step ? "✓" : index + 1}
              </div>
              <span className={`mt-2 text-[10px] font-bold sm:text-xs ${index === step ? "text-orange-700" : "text-slate-400"}`}>{stage.title}</span>
            </div>
          ))}
          <div className="transfer-demo-arrow pointer-events-none absolute left-[8%] top-3 -z-0 text-xl text-orange-500" aria-hidden="true">➜</div>
        </div>

        <div className="mt-7 rounded-2xl border border-orange-100 bg-white p-4">
          <p className="text-xs font-bold text-orange-600">الخطوة الحالية</p>
          <p className="mt-1 text-lg font-black text-[#14213d]">{stages[step].title}</p>
          <p className="mt-1 text-sm leading-7 text-slate-500">{stages[step].detail}</p>
          <button type="button" onClick={advance} disabled={step === stages.length - 1} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-orange-500 px-5 py-3 font-black text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-orange-600 disabled:cursor-default disabled:bg-slate-300 disabled:shadow-none">
            {step === stages.length - 1 ? "انتهت المحاكاة" : "التالي"}
            {step !== stages.length - 1 && <span className="text-xl" aria-hidden="true">←</span>}
          </button>
        </div>
      </div>
      <p className="mt-4 text-center text-[11px] leading-6 text-slate-500">هذه محاكاة لشكل التجربة فقط؛ لا تستقبل أموالًا ولا تنفّذ تحويلًا حقيقيًا.</p>
    </section>
  );
}
