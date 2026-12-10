import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DeliveryUploadForm from "./DeliveryUploadForm";

export const dynamic = "force-dynamic";
async function changeStatus(formData:FormData) {
  "use server";
  const user = await getCurrentUser();
  if (!user || user.role !== "PROVIDER" || user.status !== "ACTIVE") redirect("/login");
  const id = String(formData.get("id") || "");
  const next = String(formData.get("status") || "");
  if (!id || !["IN_PROGRESS", "PENDING_PAYMENT", "REJECTED"].includes(next)) return;
  const order = await prisma.order.findFirst({where:{id,providerId:user.id}});
  if (!order) return;
  const allowed = (order.status === "PAID" && next === "IN_PROGRESS") || (order.status === "REVISION_REQUESTED" && next === "IN_PROGRESS") || (order.status === "WAITING_PROVIDER_ACCEPTANCE" && ["PENDING_PAYMENT", "REJECTED"].includes(next));
  if (!allowed) return;
  await prisma.$transaction(async (tx) => {
    if (order.status === "WAITING_PROVIDER_ACCEPTANCE" && next === "PENDING_PAYMENT") {
      const profile = await tx.profile.findUnique({where:{userId:user.id},select:{availableBalance:true,reservedBalance:true,receivingCompany:true,receivingNumber:true}});
      if (!profile || !profile.receivingCompany || !profile.receivingNumber || profile.availableBalance-profile.reservedBalance < order.servicePrice) throw new Error("PROVIDER_BALANCE_NOT_ENOUGH");
      const held = await tx.profile.updateMany({
        where:{userId:user.id,availableBalance:profile.availableBalance,reservedBalance:profile.reservedBalance},
        data:{reservedBalance:{increment:order.servicePrice}}
      });
      if (held.count !== 1) throw new Error("PROVIDER_BALANCE_CONFLICT");
    }
    const updated = await tx.order.updateMany({
      where: { id, providerId: user.id, status: order.status },
      data: { status: next as "IN_PROGRESS" | "PENDING_PAYMENT" | "REJECTED" },
    });
    if (updated.count !== 1) throw new Error("ORDER_STATUS_CONFLICT");
    await tx.auditLog.create({
      data: { actorId: user.id, action: "ORDER_STATUS_UPDATED", targetId: id, details: `تم تحديث حالة الطلب إلى ${next}` },
    });
  }).catch((error) => {
    if (error instanceof Error && error.message === "PROVIDER_BALANCE_NOT_ENOUGH") redirect("/provider/orders?error=wallet");
    if (error instanceof Error && ["ORDER_STATUS_CONFLICT","PROVIDER_BALANCE_CONFLICT"].includes(error.message)) return;
    throw error;
  });
  revalidatePath("/provider/orders"); revalidatePath(`/orders/${id}`); revalidatePath("/admin/orders");
}
export default async function ProviderOrdersPage({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const query=await searchParams;
 const user=await getCurrentUser(); if(!user) redirect("/login"); if(user.role!=="PROVIDER") redirect("/account"); if(user.status!=="ACTIVE") redirect("/pending");
 const orders=await prisma.order.findMany({where:{providerId:user.id},include:{customer:{select:{displayName:true}},payments:{where:{status:"APPROVED"},take:1}},orderBy:{createdAt:"desc"}});
 const labels:Record<string,string>={WAITING_PROVIDER_ACCEPTANCE:"في انتظار موافقتك",DELIVERY_REVIEW:"مراجعة الإدارة للتسليم",PENDING_PAYMENT:"في انتظار دفع العميل",PAYMENT_REVIEW:"مراجعة الدفع",PAID:"تم الدفع",IN_PROGRESS:"قيد التنفيذ",DELIVERED:"تم التسليم",REVISION_REQUESTED:"مطلوب تعديل",COMPLETED:"مكتمل",CANCELLED:"ملغي",REJECTED:"مرفوض"};
 return <main dir="rtl" className="min-h-screen bg-slate-50 p-5 md:p-9"><section aria-labelledby="provider-orders-title" className="mx-auto max-w-5xl"><header className="mb-5"><Link href="/provider" className="font-bold text-orange-600">← لوحة مقدم الخدمة</Link></header><h1 id="provider-orders-title" className="mt-5 text-3xl font-black">طلبات العملاء</h1>{query.error==="wallet"&&<p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm font-bold text-amber-900">رصيدك المتاح أو بيانات الاستلام لا تكفي لقبول هذا الطلب. حدّث بياناتك ورصيدك أولًا.</p>}
 {orders.length===0?<p className="mt-7 rounded-2xl bg-white p-8 text-center">لا توجد طلبات حتى الآن.</p>:<div className="mt-7 space-y-4">{orders.map(o=><article key={o.id} className="rounded-2xl bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-2"><strong>{o.orderNo}</strong><span className="text-sm font-bold text-orange-600">{labels[o.status]}</span></div><p className="mt-3 text-sm text-slate-600">العميل: {o.customer.displayName}</p><p className="mt-2 text-xs text-slate-500">بيانات التواصل مخفية — تسليم العمل يتم للإدارة.</p><p className="mt-2 text-sm font-bold">مبلغ الوساطة: {o.servicePrice.toLocaleString("en-US")} جنيه</p><p className="mt-2 font-black">صافي مستحقاتك: {o.providerNet.toLocaleString("en-US")} EG</p><Link href={`/orders/${o.id}`} className="mt-4 inline-block text-sm font-bold text-orange-600">تفاصيل الطلب</Link>
 {o.status==="WAITING_PROVIDER_ACCEPTANCE"?<div className="mt-4 flex flex-wrap gap-2"><form action={changeStatus}><input type="hidden" name="id" value={o.id}/><button name="status" value="PENDING_PAYMENT" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">قبول الطلب</button></form><form action={changeStatus}><input type="hidden" name="id" value={o.id}/><button name="status" value="REJECTED" className="rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-700">رفض الطلب</button></form></div>:null}
 {o.status==="PAID"||o.status==="REVISION_REQUESTED"?<form action={changeStatus} className="mt-4 flex flex-wrap gap-2"><input type="hidden" name="id" value={o.id}/><button name="status" value="IN_PROGRESS" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white">{o.status==="PAID"?"بدء التنفيذ":"استكمال التنفيذ"}</button></form>:null}
 {o.status==="IN_PROGRESS"||o.status==="REVISION_REQUESTED"?<DeliveryUploadForm orderId={o.id}/>:null}</article>)}</div>}</section></main>;
}
