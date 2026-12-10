import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const allowed = ["INSTAPAY","VODAFONE_CASH","ORANGE_CASH","ETISALAT_CASH","WE_PAY","E_AND_MONEY"] as const;

export async function GET(request:NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "CUSTOMER" || user.status !== "ACTIVE") return NextResponse.json({message:"يجب تسجيل الدخول بحساب عميل."},{status:403});
  const amount = Number(request.nextUrl.searchParams.get("amount"));
  const company = request.nextUrl.searchParams.get("company") || "";
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100000000) return NextResponse.json({message:"اكتب مبلغًا صحيحًا بالجنيه."},{status:400});
  if (company && !allowed.includes(company as typeof allowed[number])) return NextResponse.json({message:"شركة غير صالحة."},{status:400});
  const profiles = await prisma.profile.findMany({
    where:{availableBalance:{gte:amount},receivingCompany:{in:[...allowed]},receivingNumber:{not:null},...(company?{receivingCompany:{in:company==="ETISALAT_CASH"?["ETISALAT_CASH","E_AND_MONEY"]:[company]}}:{}) ,user:{role:"PROVIDER",status:"ACTIVE",id:{not:user.id}}},
    select:{receivingCompany:true,availableBalance:true,reservedBalance:true,user:{select:{id:true,displayName:true}}},
    orderBy:{updatedAt:"desc"},take:100
  });
  const providers = profiles.filter(p=>p.availableBalance-p.reservedBalance>=amount).map(p=>({
    id:p.user.id,name:p.user.displayName,company:p.receivingCompany,
    availableBalance:Math.max(0,p.availableBalance-p.reservedBalance)
  }));
  return NextResponse.json({providers},{headers:{"Cache-Control":"private, no-store"}});
}
