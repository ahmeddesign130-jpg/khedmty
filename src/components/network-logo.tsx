import type { SVGProps } from "react";

export type NetworkCode = "INSTAPAY" | "VODAFONE_CASH" | "ORANGE_CASH" | "ETISALAT_CASH" | "WE_PAY" | "E_AND_MONEY" | "OTHER";

const marks: Record<Exclude<NetworkCode, "OTHER">, { bg: string; color: string; paths: React.ReactNode }> = {
  INSTAPAY: { bg: "#f3efff", color: "#6739b7", paths: <><path d="M7 8.5c2.8-3.1 7.2-3.1 10 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><path d="M17 15.5c-2.8 3.1-7.2 3.1-10 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><path d="m15 6 2.5 2.5L20 6M4 18l2.5-2.5L9 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="12" cy="12" r="2.1" fill="currentColor"/></> },
  VODAFONE_CASH: { bg: "#fff0f0", color: "#e60000", paths: <><path d="M12 3.3c-4.8 0-8.7 3.9-8.7 8.7s3.9 8.7 8.7 8.7 8.7-3.9 8.7-8.7-3.9-8.7-8.7-8.7Z" fill="currentColor"/><path d="M14.8 6.8c-2.8.2-5.4 2.8-5.4 5.7 0 2.7 1.9 4.5 4.2 4.5 2 0 3.5-1.4 3.5-3.2 0-1.4-.9-2.5-2.2-2.8 1.2-.8 1.7-2.5 1.2-4.2-.4 0-.8 0-1.3 0Z" fill="#fff"/></> },
  ORANGE_CASH: { bg: "#fff4eb", color: "#ff7900", paths: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="3"/><path d="M12 3v18M3 12h18" stroke="currentColor" strokeWidth="1.6" opacity=".65"/></> },
  ETISALAT_CASH: { bg: "#fff0f0", color: "#e00800", paths: <><path d="M18.7 7.1c-1.8-2.4-5.4-3.5-8.6-2.3-3.8 1.4-5.8 5.6-4.4 9.3 1.3 3.6 5.1 5.4 8.5 4.2 2.3-.8 3.8-2.7 4.3-4.8-1.7 1.2-3.8 1.4-5.5.5-2.1-1.1-2.8-3.7-1.7-5.8 1.2-2.1 4.3-2.6 7.4-1.1Z" fill="currentColor"/><circle cx="7" cy="7" r="1.5" fill="currentColor"/><circle cx="5.5" cy="17" r="1.2" fill="currentColor"/></> },
  WE_PAY: { bg: "#f4effb", color: "#5b2c91", paths: <><path d="m3.5 7 3.2 10.2 3.1-6.6 3.1 6.6L19.5 7" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round"/><path d="M7 5.2h10" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round"/></> },
  E_AND_MONEY: { bg: "#f0f8f0", color: "#188b45", paths: <><path d="M19.4 7.1a8.4 8.4 0 1 0 .4 9.1" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"/><path d="M19.4 7.1 13 7.3m6.4-.2-.3 6.2" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="12" cy="12" r="2" fill="currentColor"/></> },
};

export function NetworkLogo({ code, size = 48, className = "" }: { code: NetworkCode; size?: number; className?: string }) {
  if (code === "OTHER") return <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 ${className}`} style={{ width: size, height: size }}><svg viewBox="0 0 24 24" width={size * .52} height={size * .52} fill="none" stroke="#64748b" strokeWidth="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M7 12h10"/></svg></span>;
  const mark = marks[code];
  return <span role="img" aria-label={code === "INSTAPAY" ? "شعار إنستاباي" : code === "VODAFONE_CASH" ? "شعار فودافون كاش" : code === "ORANGE_CASH" ? "شعار أورنج كاش" : code === "ETISALAT_CASH" ? "شعار اتصالات كاش" : code === "WE_PAY" ? "شعار وي باي" : "شعار إي آند كاش"} className={`inline-flex shrink-0 items-center justify-center rounded-2xl border border-black/5 shadow-sm ${className}`} style={{ width: size, height: size, background: mark.bg, color: mark.color }}><svg viewBox="0 0 24 24" width={size * .68} height={size * .68} fill="none" aria-hidden="true">{mark.paths}</svg></span>;
}
