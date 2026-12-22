"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { UiIcon } from "@/components/ui-icon";

type Role = "CUSTOMER" | "PROVIDER" | "STORE_MANAGER" | "CASHIER" | "SUPER_ADMIN" | "MERCHANT";
type Locale = "ar" | "en";

const items: Record<Role, { href: string; label: string; icon: "search" | "clipboard-list" | "settings" | "grid" | "briefcase" | "users" | "badge-check" | "wallet" | "user-cog" | "bell" | "sparkles" | "shield" }[]> = {
  CUSTOMER: [{ href: "/pos", label: "لوحة المتجر", icon: "grid" }],
  // Only pages that exist. The merchant's own screens (products, orders,
  // renewal) are built on top of these, and are added here as they land.
  MERCHANT: [
    { href: "/open-store/status", label: "متجري", icon: "briefcase" },
    { href: "/merchant/products", label: "المنتجات", icon: "grid" },
    { href: "/merchant/orders", label: "الطلبات", icon: "clipboard-list" },
    { href: "/open-store/payment", label: "الاشتراك", icon: "wallet" },
  ],
  PROVIDER: [{ href: "/pos", label: "لوحة المتجر", icon: "grid" }],
  STORE_MANAGER: [
    { href: "/pos", label: "لوحة المتجر", icon: "grid" },
    { href: "/pos/sales", label: "الكاشير والبيع", icon: "wallet" },
    { href: "/pos/cash", label: "الوردية والخزنة", icon: "wallet" },
    { href: "/pos/sales/history", label: "فواتير البيع", icon: "clipboard-list" },
    { href: "/pos/products", label: "المنتجات", icon: "briefcase" },
    { href: "/pos/categories", label: "أقسام المنتجات", icon: "grid" },
    { href: "/pos/inventory", label: "حركة المخزون", icon: "clipboard-list" },
    { href: "/pos/purchases", label: "المشتريات", icon: "clipboard-list" },
    { href: "/pos/expenses", label: "المصروفات", icon: "wallet" },
    { href: "/pos/suppliers", label: "الموردون", icon: "users" },
    { href: "/pos/reports", label: "التقارير", icon: "badge-check" },
    { href: "/pos/staff", label: "الموظفون", icon: "user-cog" },
    { href: "/pos/settings", label: "إعدادات المتجر", icon: "settings" },
  ],
  CASHIER: [
    { href: "/pos/sales", label: "الكاشير والبيع", icon: "wallet" },
    { href: "/pos/cash", label: "الوردية والخزنة", icon: "wallet" },
    { href: "/pos/sales/history", label: "فواتير البيع", icon: "clipboard-list" },
    { href: "/settings", label: "الإعدادات", icon: "settings" },
  ],
  SUPER_ADMIN: [
    { href: "/pos", label: "لوحة المتجر", icon: "grid" },
    { href: "/pos/sales", label: "الكاشير والبيع", icon: "wallet" },
    { href: "/pos/cash", label: "الوردية والخزنة", icon: "wallet" },
    { href: "/pos/sales/history", label: "فواتير البيع", icon: "clipboard-list" },
    { href: "/pos/products", label: "المنتجات", icon: "briefcase" },
    { href: "/pos/categories", label: "أقسام المنتجات", icon: "grid" },
    { href: "/pos/inventory", label: "حركة المخزون", icon: "clipboard-list" },
    { href: "/pos/purchases", label: "المشتريات", icon: "clipboard-list" },
    { href: "/pos/expenses", label: "المصروفات", icon: "wallet" },
    { href: "/pos/suppliers", label: "الموردون", icon: "users" },
    { href: "/pos/reports", label: "التقارير", icon: "badge-check" },
    { href: "/pos/staff", label: "الموظفون", icon: "user-cog" },
    { href: "/pos/settings", label: "إعدادات المتجر", icon: "settings" },
    { href: "/admin/security", label: "مركز الأمن السيبراني", icon: "shield" },
    { href: "/assistant", label: "المساعد الذكي", icon: "sparkles" },
  ],
};

export function SideNavigation({ role, userId }: { role: Role | null; userId: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState<Locale>("ar");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); return; }
      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = Array.from(drawerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) { event.preventDefault(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { window.removeEventListener("keydown", onKeyDown); trigger?.focus(); };
  }, [open]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("khedmty-preferences-" + userId) || localStorage.getItem("khedmty-public-preferences") || "{}");
      const nextLocale: Locale = saved.locale === "en" ? "en" : "ar";
      setLocale(nextLocale);
      document.documentElement.lang = nextLocale;
      document.documentElement.dir = nextLocale === "ar" ? "rtl" : "ltr";
      document.documentElement.dataset.locale = nextLocale;
      document.documentElement.dataset.theme = saved.theme === "dark" ? "dark" : "light";
      document.documentElement.dataset.palette = saved.palette || "brand";
      document.documentElement.dataset.font = saved.font || "alexandria";
    } catch {}
  }, [userId]);

  function savePreferences(nextLocale: Locale) {
    setLocale(nextLocale);
    const previous = JSON.parse(localStorage.getItem("khedmty-preferences-" + userId) || localStorage.getItem("khedmty-public-preferences") || "{}");
    const value = JSON.stringify({ ...previous, locale: nextLocale });
    try {
      localStorage.setItem("khedmty-preferences-" + userId, value);
      localStorage.setItem("khedmty-public-preferences", value);
    } catch {}
    document.documentElement.lang = nextLocale;
    document.documentElement.dir = nextLocale === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.locale = nextLocale;
    const saved = JSON.parse(localStorage.getItem("khedmty-preferences-" + userId) || localStorage.getItem("khedmty-public-preferences") || "{}");
    document.documentElement.dataset.theme = saved.theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.palette = saved.palette || "brand";
    document.documentElement.dataset.font = saved.font || "alexandria";
    window.dispatchEvent(new Event("khedmty-preferences-change"));
  }

  const links = role ? items[role] : [
    { href: "/", label: "الرئيسية", icon: "grid" as const },
    { href: "/login", label: "تسجيل الدخول", icon: "users" as const },
  ];
  const englishLabels: Record<string, string> = {
    "طلباتي": "My orders",
    "الإشعارات": "Notifications",
    "الإعدادات": "Settings",
    "المساعد الذكي": "AI assistant",
    "طلباتي المسندة": "Assigned orders",
    "سجل المستحقات": "Earnings history",
    "ملفي وبياناتي": "My profile",
    "التنبيهات": "Alerts",
    "طلبات اعتماد الوسطاء": "Provider applications",
    "إدارة المستخدمين": "Manage users",
    "عمليات الوساطة": "Escrow orders",
    "مراجعة التحويلات": "Review transfers",
    "إعدادات المنصة": "Platform settings",
    "الوسطاء": "Providers",
    "مراجعة العمليات": "Review transactions",
    "المدفوعات": "Payments",
    "إدارة المسؤولين": "Manage administrators",
    "مركز الأمن السيبراني": "Security center",
    "طلبات الوساطة": "Transfer requests",
    "لوحة الإدارة": "Admin panel",
    "لوحة المتجر": "Store dashboard",
    "الكاشير والبيع": "POS checkout",
    "المنتجات والمخزون": "Products & inventory",
    "المنتجات": "Products",
    "أقسام المنتجات": "Categories",
    "حركة المخزون": "Stock movements",
    "المشتريات": "Purchases",
    "المصروفات": "Expenses",
    "الموردون": "Suppliers",
    "التقارير": "Reports",
    "الوردية والخزنة": "Cash register",
    "إعدادات المتجر": "Store settings",
    "فواتير البيع": "Sales invoices",
    "إدارة النظام": "System administration",
    "الرئيسية": "Home",
    "تسجيل الدخول": "Log in",
    "إنشاء حساب": "Create account",
  };
  const visibleLinks = locale === "en" ? links.map((item) => ({ ...item, label: englishLabels[item.label] || item.label })) : links;

  return (
    <>
      <button ref={triggerRef} type="button" aria-label={locale === "en" ? "Open Togarya menu" : "فتح قائمة تجاري"} aria-expanded={open} aria-controls="khedmty-side-menu" aria-hidden={open} tabIndex={open ? -1 : 0}
          onClick={() => setOpen(true)}
          className={`khedmty-menu-trigger fixed right-3 top-[13px] z-[50] inline-flex h-[42px] w-[42px] items-center justify-center rounded-[13px] border-0 bg-[#14213d] text-white shadow-none transition hover:bg-[#243957] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${open ? "invisible pointer-events-none opacity-0" : ""}`}>
          <UiIcon name="menu" size={26} strokeWidth={2.5} />
        </button>
      {open && <button type="button" aria-label={locale === "en" ? "Close menu" : "إغلاق القائمة"} onClick={() => setOpen(false)} className="khedmty-menu-backdrop fixed inset-0 z-[80] cursor-default bg-[#14213d]/40 backdrop-blur-[3px]" />}
      <aside ref={drawerRef} role="dialog" aria-modal="true" inert={!open} id="khedmty-side-menu" dir={locale === "en" ? "ltr" : "rtl"} aria-label={locale === "en" ? "Main menu" : "القائمة الرئيسية"} aria-hidden={!open}
        data-open={open ? "true" : "false"}
        className="khedmty-side-drawer fixed top-0 z-[90] flex h-[100dvh] w-[min(88vw,360px)] flex-col overflow-y-auto border-slate-100/80 bg-white p-5 shadow-2xl">
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <div className="min-w-0">
            <p className="whitespace-nowrap text-2xl font-black leading-tight tracking-normal text-[#14213d]">{locale === "en" ? "Togarya" : "تجاري"}</p>
          </div>
          <button ref={closeRef} type="button" onClick={() => setOpen(false)} aria-label={locale === "en" ? "Close menu" : "إغلاق القائمة"} className="ios-icon-glass relative z-[100] h-10 w-10 shrink-0 cursor-pointer touch-manipulation text-slate-600 hover:bg-orange-50" style={{ pointerEvents: "auto" }}><UiIcon name="x" size={22} /></button>
        </div>

        <nav aria-label={locale === "en" ? "Page navigation" : "التنقل بين الصفحات"} className="flex flex-col gap-2">
          {visibleLinks.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)}
              aria-current={pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/")) ? "page" : undefined}
              className={`glassy-nav-tab flex min-h-14 w-full min-w-0 items-center gap-3 rounded-2xl px-3 py-3 text-start font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/")) ? "is-active" : ""}`}>
              <span className="glassy-nav-icon h-11 w-11 shrink-0"><UiIcon name={item.icon} size={21} strokeWidth={2.2} /></span>
              <span className="min-w-0 flex-1 truncate leading-6">{item.label}</span>
              <span className="shrink-0 text-slate-300"><UiIcon name="chevron-left" size={17} /></span>
            </a>
          ))}
        </nav>

        <section className="mt-6 rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <div className="mb-3 flex items-center gap-2 font-black text-[#14213d]"><UiIcon name="settings" size={19} /> {locale === "en" ? "Site language" : "لغة الموقع"}</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" aria-pressed={locale === "ar"} onClick={() => savePreferences("ar")} className={`menu-preference-button ${locale === "ar" ? "is-active" : ""}`}><UiIcon name="languages" size={17}/> العربية</button>
            <button type="button" aria-pressed={locale === "en"} onClick={() => savePreferences("en")} className={`menu-preference-button ${locale === "en" ? "is-active" : ""}`}><UiIcon name="globe" size={17}/> English</button>
          </div>
       </section>

        {role && <form action="/api/auth/logout" method="POST" className="mt-auto border-t border-slate-100 pt-4">
          <button type="submit" className="flex min-h-12 w-full min-w-0 items-center gap-3 rounded-xl px-3 py-3 text-start font-bold text-red-600 transition hover:bg-red-50">
            <span className="ios-icon-glass h-10 w-10 shrink-0 text-red-500"><UiIcon name="log-out" size={20} /></span><span className="min-w-0 flex-1">{locale === "en" ? "Log out" : "تسجيل الخروج"}</span>
          </button>
        </form>}
      </aside>
    </>
  );
}
