"use client";

import { useState } from "react";
import { productBaseUrl } from "@/config/product.mjs";

type Change = { id: string; file: string; header: string; value: string; line: string; note: string };
type Finding = { id: string; title: string; severity: "high" | "medium" | "low" | "info"; detail: string; fix: string; change?: Change | null };
type Report = { target: string; checkedAt: string; status: string; findings: Finding[] };

const labels = { high: "High", medium: "Medium", low: "Low", info: "Info" };

export function SecurityScanner() {
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fixNote, setFixNote] = useState("");
  const [fixing, setFixing] = useState("");

  async function runScan() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/security-scan", { method: "POST", cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "The check could not finish.");
      setReport(data as Report);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something unexpected went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function recordFix(id: string) {
    setFixing(id);
    setFixNote("");
    try {
      const response = await fetch("/api/admin/security-scan/fix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setFixNote(data?.message || "Nothing was changed.");
        return;
      }
      setFixNote(data?.message || "Recorded.");
      // The only proof that matters is the next scan: run it again.
      await runScan();
    } catch {
      setFixNote("Nothing was changed: the request did not reach the server.");
    } finally {
      setFixing("");
    }
  }

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-black">Site security check</h2>
          <p className="mt-2 text-sm leading-7 text-slate-600">The target is fixed to the official Togarya production domain; no outside address can be entered.</p>
          <p dir="ltr" className="mt-2 inline-flex rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-800">{productBaseUrl() || "This site"}</p>
        </div>
        <button type="button" onClick={runScan} disabled={busy} className="min-h-12 rounded-xl bg-orange-600 px-5 py-3 font-extrabold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-400">{busy ? "Checking..." : "Start the security check"}</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
      {fixNote && <p role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">{fixNote}</p>}
      {report && <div className="mt-6 border-t border-slate-200 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black">The check result</h3>
          <span className="text-xs text-slate-500">{new Date(report.checkedAt).toLocaleString("ar-EG")}</span>
        </div>
        <p className="mt-2 text-sm text-slate-600">{report.status}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {report.findings.map((finding) => <article key={finding.id} className="rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-extrabold">{finding.title}</h4>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${finding.severity === "high" ? "bg-red-100 text-red-800" : finding.severity === "medium" ? "bg-amber-100 text-amber-900" : finding.severity === "low" ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-700"}`}>{labels[finding.severity]}</span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-700">{finding.detail}</p>
            <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-800"><strong>Suggested fix:</strong> {finding.fix}</p>
            {finding.change ? <div className="mt-3 rounded-xl border border-orange-200 bg-orange-50 p-3">
              <p className="text-sm leading-6 text-orange-950">{finding.change.note}</p>
              <p className="mt-2 text-xs font-bold text-orange-900">The exact change, in {finding.change.file}:</p>
              <code dir="ltr" className="mt-1 block overflow-x-auto rounded-lg bg-white p-2 text-xs text-slate-800">{finding.change.line}</code>
              <p className="mt-2 text-xs text-orange-900">This is a configuration change, so it reaches the site on the next deploy. The check runs again right after you press, and shows the real result.</p>
              <button type="button" onClick={() => recordFix(finding.id)} disabled={fixing === finding.id} className="mt-3 min-h-10 rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700 disabled:bg-slate-400">{fixing === finding.id ? "Recording..." : "Record this fix"}</button>
            </div> : <p className="mt-3 text-xs font-semibold text-slate-500">This one cannot be fixed by a configuration change, so nothing here will touch it.</p>}
          </article>)}
        </div>
      </div>}
    </section>
  );
}
