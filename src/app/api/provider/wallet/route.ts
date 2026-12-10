import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const companies = ["INSTAPAY","VODAFONE_CASH","ORANGE_CASH","ETISALAT_CASH","WE_PAY","E_AND_MONEY"] as const;
const schema = z.object({
  receivingCompany: z.enum(companies),
  receivingNumber: z.string().trim().min(5).max(80),
  availableBalance: z.number().int().min(0).max(100000000),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "PROVIDER" || user.status !== "ACTIVE") return NextResponse.json({message:"غير مصرح."},{status:403});
  const profile = await prisma.profile.findUnique({where:{userId:user.id},select:{receivingCompany:true,receivingNumber:true,availableBalance:true,reservedBalance:true}});
  return NextResponse.json({wallet:profile ? {...profile, spendableBalance:Math.max(0,profile.availableBalance-profile.reservedBalance)} : null},{headers:{"Cache-Control":"private, no-store"}});
}

export async function PUT(request:NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== "PROVIDER" || user.status !== "ACTIVE") return NextResponse.json({message:"غير مصرح."},{status:403});
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({message:"راجع الشركة ورقم الاستلام والمبلغ."},{status:400});
  const profile = await prisma.profile.findUnique({where:{userId:user.id},select:{reservedBalance:true}});
  if (!profile) return NextResponse.json({message:"بيانات الحساب غير مكتملة."},{status:404});
  if (parsed.data.availableBalance < profile.reservedBalance) return NextResponse.json({message:"لا يمكن جعل الرصيد أقل من المبالغ المحجوزة لطلبات جارية."},{status:409});
  await prisma.profile.update({where:{userId:user.id},data:parsed.data});
  return NextResponse.json({success:true,message:"تم تحديث بيانات الاستلام والرصيد."},{headers:{"Cache-Control":"no-store"}});
}
