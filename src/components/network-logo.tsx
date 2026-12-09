export type NetworkCode = "INSTAPAY" | "VODAFONE_CASH" | "ORANGE_CASH" | "ETISALAT_CASH" | "WE_PAY" | "E_AND_MONEY" | "OTHER";

// These are real image assets for the Egyptian payment brands, not CSS/SVG recreations.
const BRAND_IMAGES: Partial<Record<NetworkCode, { src: string; alt: string }>> = {
  INSTAPAY: {
    src: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/b9/dd/c3/b9ddc3bb-2ac7-e6ea-757d-011f16583a3a/AppIcon-0-0-1x_U007emarketing-0-11-0-sRGB-0-85-220.png/1024x1024bb.png",
    alt: "شعار تطبيق InstaPay Egypt",
  },
  WE_PAY: {
    src: "https://www.te.eg/wps/wcm/connect/782c437b-b138-4b70-a3c7-7627c999018d/we_pay_logo_1024X1024.jpg?CACHEID=782c437b-b138-4b70-a3c7-7627c999018d&MOD=AJPERES",
    alt: "شعار WE Pay الرسمي",
  },
  ETISALAT_CASH: {
    src: "https://fastly.mwm-storage.mwmcdn.com/raw_files/ece7909b-4bd0-4bc8-a70a-3a1a1322ce29",
    alt: "شعار e& money Egypt",
  },
  E_AND_MONEY: {
    src: "https://fastly.mwm-storage.mwmcdn.com/raw_files/ece7909b-4bd0-4bc8-a70a-3a1a1322ce29",
    alt: "شعار e& money Egypt",
  },
  ORANGE_CASH: {
    src: "https://media.egyin.com/ArticleUpload/2025/8/27/d348ecefc59798c34d2b_1816_120113.jpg",
    alt: "شعار أورنج كاش",
  },
  VODAFONE_CASH: {
    src: "https://images.alborsaanews.com/2023/03/v77I69VK-1678308983_456_47104_2022vodafonecash.-jpeg.webp",
    alt: "شعار فودافون كاش",
  },
};

export function NetworkLogo({ code, size = 48, className = "" }: { code: NetworkCode; size?: number; className?: string }) {
  if (code === "OTHER") {
    return (
      <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 ${className}`} style={{ width: size, height: size }}>
        <span className="text-2xl font-semibold">+</span>
      </span>
    );
  }

  const brand = BRAND_IMAGES[code];
  if (!brand) return null;

  return (
    <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white ${className}`} style={{ width: size, height: size }}>
      <img
        src={brand.src}
        alt={brand.alt}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full w-full object-contain"
      />
    </span>
  );
}
