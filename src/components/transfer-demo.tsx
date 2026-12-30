"use client";

import { useState } from "react";

type DemoStep = "decision" | "upload" | "cancelled" | "attached";

export function TransferDemo() {
  const [step, setStep] = useState<DemoStep>("decision");
  const [receipt, setReceipt] = useState<File | null>(null);

  function restart() {
    setReceipt(null);
    setStep("decision");
  }

  return (
    <section aria-labelledby="transfer-demo-title" className="transfer-demo rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_12px_32px_rgba(20,33,61,.08)] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-orange-600">An illustrative demo</p>
          <h2 id="transfer-demo-title" className="mt-1 text-lg font-bold text-[#14213d]">Confirm the operation</h2>
        </div>
        <span className="rounded-lg border border-orange-100 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700">Choose the action</span>
      </div>

      {step === "decision" && (
        <div className="mt-5">
          <div className="rounded-xl border border-slate-200 bg-[#f7f8fb] p-4">
            <div className="flex items-center justify-between text-xs text-slate-600"><span>A demo transfer request</span><span className="font-semibold text-[#14213d]">Under review</span></div>
            <div className="mt-4 flex items-end justify-between"><span className="text-sm text-slate-600">Amount due</span><strong className="text-2xl font-bold text-[#14213d]">500 <small className="text-sm font-medium">pounds</small></strong></div>
            <div className="mt-3 border-t border-slate-200 pt-3 text-xs leading-6 text-slate-600">Read the details of the operation, then choose Confirm to continue or Cancel to go back.</div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setStep("cancelled")} className="min-h-12 rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-bold text-rose-700 transition hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500">Cancel</button>
            <button type="button" onClick={() => setStep("upload")} className="min-h-12 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-orange-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500">Confirm</button>
          </div>
        </div>
      )}

      {step === "upload" && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center gap-2 text-emerald-800"><span className="text-xl">✓</span><h3 className="text-base font-bold">The choice is confirmed</h3></div>
          <p className="mt-2 text-sm leading-6 text-slate-700">Next step: attach a photo of the transfer receipt for review.</p>
          <label className="mt-4 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-white px-3 py-4 text-center">
            <span className="text-2xl">📷</span>
            <span className="mt-2 text-sm font-semibold text-[#14213d]">{receipt ? receipt.name : "Tap to choose the receipt photo"}</span>
            <span className="mt-1 text-xs text-slate-500">JPG or PNG or WEBP</span>
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setReceipt(event.target.files?.[0] ?? null)} />
          </label>
          <button type="button" disabled={!receipt} onClick={() => setStep("attached")} className="mt-3 min-h-11 w-full rounded-lg bg-orange-500 px-4 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-300">Confirm attaching the photo</button>
          <button type="button" onClick={restart} className="mt-2 w-full rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-white">Back</button>
          <p className="mt-2 text-[10px] leading-5 text-slate-500">This is a demo of the interface only; choosing a photo here sends it nowhere and performs no real transfer.</p>
        </div>
      )}

      {step === "attached" && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
          <span className="text-3xl">✓</span>
          <h3 className="mt-2 text-base font-bold text-emerald-800">The receipt photo is chosen</h3>
          <p className="mt-2 text-sm text-slate-700">{receipt?.name}</p>
          <p className="mt-2 text-xs text-slate-600">In the real flow the photo goes for review, and a receipt on its own is not proof that the money arrived.</p>
          <button type="button" onClick={restart} className="mt-4 min-h-10 rounded-lg bg-[#14213d] px-5 text-sm font-semibold text-white">Run it again</button>
        </div>
      )}

      {step === "cancelled" && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-5 text-center">
          <span className="text-3xl">↩</span>
          <h3 className="mt-2 text-base font-bold text-rose-800">The operation was cancelled</h3>
          <p className="mt-2 text-sm text-slate-700">It did not move on to the receipt step.</p>
          <button type="button" onClick={restart} className="mt-4 min-h-10 rounded-lg bg-[#14213d] px-5 text-sm font-semibold text-white">Try again</button>
        </div>
      )}
    </section>
  );
}
