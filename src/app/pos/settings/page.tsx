import {redirect} from "next/navigation";
import {getCurrentUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {PosStoreSettings} from "@/components/pos-store-settings";
export const dynamic="force-dynamic";
export default async function PosSettingsPage(){const user=await getCurrentUser();if(!user)redirect("/login");if(!["SUPER_ADMIN","STORE_MANAGER"].includes(user.role))redirect("/pos/sales");const settings=await prisma.storeSettings.findUnique({where:{id:"main"}});return <main dir="ltr" className="min-h-screen bg-[#f5f7fb] px-3 pb-10 pt-20 text-[#14213d] sm:px-5 sm:pt-24"><div className="mx-auto max-w-3xl"><h1 className="text-2xl font-black">Store settings</h1><p className="mt-2 text-sm text-slate-500">The store details and tax that appear on invoices.</p><div className="mt-5"><PosStoreSettings initial={{storeName:settings?.storeName||"My store",phone:settings?.phone||"",address:settings?.address||"",taxRate:settings?.taxRate||0,maxCashierDiscountPercent:settings?.maxCashierDiscountPercent??10,receiptNote:settings?.receiptNote||""}}/></div>
<section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-black">Sign out</h2><p className="mt-2 text-sm text-slate-500">Closes your session on this device and returns you to the homepage as a guest.</p><form action="/api/auth/logout" method="POST" className="mt-4"><button type="submit" className="min-h-12 rounded-xl bg-[#14213d] px-5 py-3 font-black text-white">Sign out of the account</button></form></section>
</div></main>}
