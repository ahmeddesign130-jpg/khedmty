export type NetworkCode = "INSTAPAY" | "VODAFONE_CASH" | "ORANGE_CASH" | "ETISALAT_CASH" | "WE_PAY" | "E_AND_MONEY" | "OTHER";

const circleStyle = "flex shrink-0 flex-col items-center justify-center rounded-full border-[1.5px] border-slate-300 bg-white text-center shadow-[0_4px_14px_rgba(0,0,0,.05)] transition-transform";

function BrandMark({ code }: { code: Exclude<NetworkCode, "OTHER"> }) {
  if (code === "WE_PAY") return <><span className="text-[25px] font-normal leading-none tracking-[-2px] text-slate-600" style={{ transform: "rotate(-18deg)" }}>we</span><span className="mt-1 rounded-md bg-gradient-to-br from-purple-700 to-purple-950 px-3 py-1 text-base font-extrabold italic leading-none text-white shadow-sm" style={{ transform: "rotate(-25deg)" }}>Pay</span></>;
  if (code === "ETISALAT_CASH" || code === "E_AND_MONEY") return <><span className="relative text-[35px] font-extrabold leading-none tracking-[-3px] text-white" style={{ transform: "rotate(-12deg)" }}>e&amp;<small className="absolute -right-3 -top-1 text-[10px] tracking-normal">eg</small></span><span className="mt-1 text-[18px] font-extrabold leading-none text-white">كاش</span></>;
  if (code === "ORANGE_CASH") return <><svg viewBox="0 0 64 30" width="60" height="29" fill="none" aria-hidden="true"><path d="M5 25 27 3M27 3H10M27 3v17" stroke="#111827" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><path d="m37 5 22 22M59 27H42m17 0V10" stroke="#f97316" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg><span className="mt-1 text-[18px] font-extrabold leading-tight text-slate-900">اورنچ<br/>كاش</span></>;
  if (code === "INSTAPAY") return <><span className="flex items-center gap-0.5 text-[34px] font-black italic leading-none"><span className="text-violet-900">i</span><span className="inline-flex flex-col gap-[3px]"><i className="h-[5px] w-[13px] skew-x-[-28deg] rounded-sm bg-orange-500"/><i className="h-[5px] w-[13px] skew-x-[-28deg] rounded-sm bg-green-600"/></span><span className="text-violet-900">P</span></span><span className="mt-1 text-[11px] font-black tracking-[1px] text-slate-900">INSTAPAY</span></>;
  return <><span className="relative mb-1 flex items-center justify-center" style={{ transform: "rotate(-32deg)" }}><span className="relative h-10 w-7 rounded-md border-[3px] border-white"><span className="absolute bottom-[2px] left-1/2 h-[3px] w-2 -translate-x-1/2 rounded-full bg-white"/></span><span className="ml-[-7px] h-3 w-6 rotate-[-18deg] rounded-sm border border-white bg-green-500"/></span><span className="text-[17px] font-bold italic text-white" style={{ transform: "rotate(-20deg)" }}>cash</span></>;
}

export function NetworkLogo({ code, size = 48, className = "" }: { code: NetworkCode; size?: number; className?: string }) {
  if (code === "OTHER") {
    return <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size * .5} height={size * .5} fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M7 12h10"/></svg>
    </span>;
  }
  const red = code === "ETISALAT_CASH" || code === "E_AND_MONEY" || code === "VODAFONE_CASH";
  const isVodafone = code === "VODAFONE_CASH";
  return <span role="img" aria-label={code === "INSTAPAY" ? "InstaPay" : code === "WE_PAY" ? "WE Pay" : code === "ORANGE_CASH" ? "أورنج كاش" : isVodafone ? "فودافون كاش" : "e& كاش"} className={`${circleStyle} ${red ? "border-[#e61c24] bg-[#e61c24]" : ""} ${className}`} style={{ width: size, height: size, padding: size > 60 ? 8 : 4 }}>
    <BrandMark code={code}/>
  </span>;
}
