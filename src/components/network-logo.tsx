export type NetworkCode = "INSTAPAY" | "VODAFONE_CASH" | "ORANGE_CASH" | "ETISALAT_CASH" | "WE_PAY" | "E_AND_MONEY" | "OTHER";

const logos: Record<Exclude<NetworkCode, "OTHER">, { src: string; alt: string }> = {
  INSTAPAY: { src: "/payment-logos/instapay.svg", alt: "InstaPay" },
  VODAFONE_CASH: { src: "https://cdn.simpleicons.org/vodafone/E60000", alt: "Vodafone Cash" },
  ORANGE_CASH: { src: "https://cdn.simpleicons.org/orange/FF7900", alt: "Orange Cash" },
  ETISALAT_CASH: { src: "https://cdn.simpleicons.org/etisalat/E60000", alt: "e& money" },
  WE_PAY: { src: "https://cdn.simpleicons.org/telecomegypt/5B2C91", alt: "WE Pay" },
  E_AND_MONEY: { src: "https://cdn.simpleicons.org/etisalat/E60000", alt: "e& money" },
};

export function NetworkLogo({ code, size = 48, className = "" }: { code: NetworkCode; size?: number; className?: string }) {
  if (code === "OTHER") {
    return <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" width={size * .5} height={size * .5} fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M7 12h10"/></svg>
    </span>;
  }
  const logo = logos[code];
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-white p-1.5 ${className}`} style={{ width: size, height: size }}>
    <img src={logo.src} alt={logo.alt} width={size - 12} height={size - 12} loading="eager" decoding="async" className="h-full w-full object-contain" />
  </span>;
}
