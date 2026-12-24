"use client";

import { useEffect, useState } from "react";
import { setSiteLocale } from "@/components/preference-initializer";
import { UiIcon } from "@/components/ui-icon";

type Locale = "ar" | "en";
type Palette = "brand" | "orange" | "ocean" | "emerald" | "violet" | "rose" | "teal" | "amber";
type Preferences = { locale: Locale; theme: "light"; palette: Palette; font: "alexandria" };
const defaults: Preferences = { locale: "ar", theme: "light", palette: "brand", font: "alexandria" };
const palettes: { id: Palette; label: string; color: string }[] = [
  { id: "brand", label: "Togarya green", color: "#0F5132" }, { id: "ocean", label: "Blue", color: "#168aad" },
  { id: "emerald", label: "Green", color: "#15966b" }, { id: "violet", label: "Purple", color: "#7954c8" },
  { id: "rose", label: "Pink", color: "#d94b78" }, { id: "teal", label: "Turquoise", color: "#0d9488" },
  { id: "amber", label: "Gold", color: "#c58a12" },
];
function preferenceKey(userId: string) { return "khedmty-preferences-" + userId; }
function applyPreferences(p: Preferences) {
  const root = document.documentElement;
  root.lang = p.locale;
  root.dir = p.locale === "ar" ? "rtl" : "ltr";
  root.dataset.locale = p.locale;
  root.dataset.theme = "light";
  root.dataset.palette = p.palette;
  root.dataset.font = "alexandria";
  window.dispatchEvent(new Event("khedmty-preferences-change"));
}
export function AppearanceLanguageControls({ userId }: { userId: string }) {
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(preferenceKey(userId)) || localStorage.getItem("khedmty-public-preferences") || "{}") as Partial<Preferences>;
      const next: Preferences = { ...defaults, ...saved, theme: "light", font: "alexandria" };
      setPreferences(next);
      applyPreferences(next);
    } catch { applyPreferences(defaults); }
    setReady(true);
  }, [userId]);
  function save<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    const next: Preferences = { ...preferences, [key]: value, theme: "light", font: "alexandria" };
    setPreferences(next);
    try {
      const serialized = JSON.stringify(next);
      localStorage.setItem(preferenceKey(userId), serialized);
      localStorage.setItem("khedmty-public-preferences", serialized);
    } catch {}
    applyPreferences(next);
  }
  if (!ready) return null;
  return (
    <section className="settings-surface rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3"><span className="ui-icon-tile"><UiIcon name="languages" size={25}/></span><div><h2 className="text-xl font-black text-[#14213d]">Site language</h2><p className="mt-1 text-sm text-slate-500">Change the language and it applies to the site and remembers your choice.</p></div></div>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => { save("locale","ar"); setSiteLocale("ar"); }} aria-pressed={preferences.locale==="ar"} className={`settings-choice rounded-xl border px-3 py-4 font-bold transition ${preferences.locale==="ar"?"is-selected":""}`}>Arabic</button>
        <button type="button" onClick={() => { save("locale","en"); setSiteLocale("en"); }} aria-pressed={preferences.locale==="en"} className={`settings-choice rounded-xl border px-3 py-4 font-bold transition ${preferences.locale==="en"?"is-selected":""}`}>English</button>
      </div>
      <div className="mt-7 border-t border-slate-100 pt-6"><h3 className="font-black text-[#14213d]">Site colours</h3><p className="mt-1 text-sm text-slate-500">Coordinated palettes that keep the text readable and the contrast strong.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{palettes.map(p=><button key={p.id} type="button" onClick={()=>save("palette",p.id)} aria-pressed={preferences.palette===p.id} className={`flex min-h-12 items-center gap-2 rounded-xl border p-3 text-sm font-bold ${preferences.palette===p.id?"is-selected border-slate-400":"border-slate-200"}`}><span className="h-5 w-5 rounded-full" style={{background:p.color}}/>{p.label}</button>)}</div>
      </div>
      <p className="mt-6 border-t border-slate-100 pt-5 text-xs leading-6 text-slate-500">The Togarya interface uses one light look and clear type across every page.</p>
    </section>
  );
}
