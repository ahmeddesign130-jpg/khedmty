import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PosCashSession } from "@/components/pos-cash-session";
export const dynamic="force-dynamic";
export default async function PosCashPage(){const user=await getCurrentUser();if(!user)redirect("/login");if(!["SUPER_ADMIN","STORE_MANAGER","CASHIER"].includes(user.role))redirect("/pos");const session=await prisma.cashSession.findFirst({where:{userId:user.id,closedAt:null},orderBy:{openedAt:"desc"}});return <main dir="ltr" className="min-h-screen bg-[#f5f7fb] px-3 pb-10 pt-20 text-[#14213d] sm:px-5 sm:pt-24"><div className="mx-auto max-w-2xl"><h1 className="text-2xl font-black">Shift and till</h1><p className="mt-2 text-sm text-slate-500">Record the opening balance and match the cash when you close.</p><div className="mt-5"><PosCashSession initialSession={session?{id:session.id,openingBalance:session.openingBalance,openedAt:session.openedAt.toISOString()}:null}/></div></div></main>}
