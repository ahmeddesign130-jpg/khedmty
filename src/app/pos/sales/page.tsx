import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PosTerminal } from "@/components/pos-terminal";

export default async function PosSalesPage(){const user=await getCurrentUser();if(!user)redirect("/login");if(!["SUPER_ADMIN","STORE_MANAGER","CASHIER"].includes(user.role))redirect("/account");const session = await prisma.cashSession.findFirst({ where: { userId: user.id, closedAt: null }, select: { id: true } });return <main className="min-h-screen bg-[#f5f7fb] px-3 pb-10 pt-20 text-[#14213d] sm:px-5 sm:pt-24"><div className="mx-auto max-w-7xl"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="text-xs font-bold text-orange-700">Point of sale</p><h1 className="mt-1 text-2xl font-black break-words">Cashier and sales</h1><p className="mt-1 text-sm text-slate-500">Scan the barcode or search for the product, then finish the invoice.</p></div><a href="/pos" className="shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold">Store dashboard</a></div><PosTerminal hasOpenSession={!!session}/></div></main>}
