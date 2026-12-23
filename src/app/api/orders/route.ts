import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { z } from "zod";
import { calculateOrderPricing } from "@/lib/pricing.mjs";
import { failureResponseShape } from "@/lib/api-failure.mjs";

export const dynamic = "force-dynamic";
const orderSchema = z.object({
  serviceId: z.string().min(1).optional(),
  providerId: z.string().min(1).optional(),
  amount: z.number().int().positive().max(100000000).optional(),
  customerContact: z.string().trim().min(1).max(160).optional(),
}).refine(v => !!v.serviceId || (!!v.providerId && !!v.amount), {message:"بيانات الطلب غير مكتملة."});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ success:false,message:"يجب تسجيل الدخول أولاً" },{status:401});
    const where = user.role==="SUPER_ADMIN" ? {} : user.role==="PROVIDER" ? {providerId:user.id} : {customerId:user.id};
    const orders = await prisma.order.findMany({where,include:{
      customer:{select:{id:true,displayName:true,email:true}},provider:{select:{id:true,displayName:true,email:true}},payments:true
    },orderBy:{createdAt:"desc"}});
    const safeOrders = user.role==="SUPER_ADMIN" ? orders : orders.map(order=>({
      ...order,customer:{id:order.customer.id,displayName:order.customer.displayName},provider:{id:order.provider.id,displayName:order.provider.displayName},
      customerContact:undefined,servicePrice:user.role==="PROVIDER"?order.providerNet:order.total,commission:undefined,commissionRate:undefined,
      providerNet:undefined,total:user.role==="PROVIDER"?order.providerNet:order.total,
      payments:order.payments.map(payment=>({id:payment.id,method:payment.method,amount:payment.amount,status:payment.status,createdAt:payment.createdAt}))
    }));
    return NextResponse.json({success:true,orders:safeOrders},{headers:{"Cache-Control":"private,no-store,max-age=0"}});
  } catch(error) {
    console.error("GET_ORDERS_ERROR:",error);
    return failureResponseShape(error, { label: "orders", message: "حدث خطأ أثناء تحميل الطلبات" });
  }
}

export async function POST(request:Request) {
  try {
    const user=await getCurrentUser();
    if(!user)return NextResponse.json({success:false,message:"يجب تسجيل الدخول أولاً"},{status:401});
    if(user.role!=="CUSTOMER"||user.status!=="ACTIVE")return NextResponse.json({success:false,message:"هذه الخاصية للعملاء النشطين فقط"},{status:403});
    const validation=orderSchema.safeParse(await request.json());
    if(!validation.success)return NextResponse.json({success:false,message:"بيانات الطلب غير صحيحة"},{status:400});
    const order=await prisma.$transaction(async tx=>{
      let providerId=validation.data.providerId||"",amount=validation.data.amount||0,serviceId:string|null=null;
      if(validation.data.serviceId){
        const service=await tx.service.findUnique({where:{id:validation.data.serviceId},select:{id:true,providerId:true,price:true,status:true}});
        if(!service||service.status!=="APPROVED")throw new Error("SERVICE_NOT_AVAILABLE");
        providerId=service.providerId;amount=service.price;serviceId=service.id;
      }
      const provider=await tx.user.findUnique({where:{id:providerId},select:{id:true,role:true,status:true,profile:{select:{receivingCompany:true,receivingNumber:true,availableBalance:true,reservedBalance:true}}}});
      if(!provider||provider.role!=="PROVIDER"||provider.status!=="ACTIVE"||provider.id===user.id)throw new Error("PROVIDER_NOT_AVAILABLE");
      const p=provider.profile;
      if(!p?.receivingCompany||!p.receivingNumber||p.availableBalance-p.reservedBalance<amount)throw new Error("PROVIDER_INSUFFICIENT_BALANCE");
      const settings=await tx.platformSettings.findUnique({where:{id:"main"},select:{commissionRate:true}});
      const pricing=calculateOrderPricing(amount,settings?.commissionRate??20);
      return tx.order.create({data:{
        orderNo:`KH-${Date.now()}-${crypto.randomUUID().slice(0,6).toUpperCase()}`,
        serviceId,customerId:user.id,customerContact:validation.data.customerContact?.trim() || null,providerId,...pricing,status:"WAITING_PROVIDER_ACCEPTANCE"
      }});
    },{isolationLevel:"Serializable"});
    return NextResponse.json({success:true,message:"تم إرسال طلبك للوسيط، وسيظهر لك بعد موافقته.",order:{id:order.id,orderNo:order.orderNo,total:order.total,status:order.status}},{status:201,headers:{"Cache-Control":"private,no-store,max-age=0"}});
  } catch(error) {
    if(error instanceof Error&&error.message==="PROVIDER_INSUFFICIENT_BALANCE")return NextResponse.json({success:false,message:"رصيد الوسيط المتاح لم يعد يكفي هذا المبلغ."},{status:409});
    if(error instanceof Error&&(error.message==="SERVICE_NOT_AVAILABLE"||error.message==="PROVIDER_NOT_AVAILABLE"))return NextResponse.json({success:false,message:"الوسيط غير متاح حاليًا."},{status:404});
    console.error("CREATE_ORDER_ERROR:",error);
    return failureResponseShape(error, { label: "orders", message: "حدث خطأ أثناء إنشاء الطلب" });
  }
}
