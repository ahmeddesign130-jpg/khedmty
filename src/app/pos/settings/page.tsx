import {redirect} from "next/navigation";
import {getCurrentUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {PosStoreSettings} from "@/components/pos-store-settings";
export const dynamic="force-dynamic";
export default async function PosSettingsPage(){const user=await getCurrentUser();if(!user)redirect("/login");if(!["SUPER_ADMIN","STORE_MANAGER"].includes(user.role))redirect("/pos/sales");const settings=await prisma.storeSettings.findUnique({where:{id:"main"}});return <main dir="rtl" className="min-h-screen bg-[#f5f7fb] px-3 pb-10 pt-20 text-[#14213d] sm:px-5 sm:pt-24"><div className="mx-auto max-w-3xl"><h1 className="text-2xl font-black">إعدادات المتجر</h1><p className="mt-2 text-sm text-slate-500">بيانات المتجر والضريبة التي تظهر في الفواتير.</p><div className="mt-5"><PosStoreSettings initial={{storeName:settings?.storeName||"متجري",phone:settings?.phone||"",address:settings?.address||"",taxRate:settings?.taxRate||0,maxCashierDiscountPercent:settings?.maxCashierDiscountPercent??10,receiptNote:settings?.receiptNote||""}}/></div></div></main>}
