import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
import {getCurrentUser} from "@/lib/auth";
export const dynamic="force-dynamic";
export async function GET(){const user=await getCurrentUser();if(!user)return NextResponse.json({message:"يجب تسجيل الدخول."},{status:401});if(!["SUPER_ADMIN","STORE_MANAGER","CASHIER"].includes(user.role))return NextResponse.json({message:"غير مصرح."},{status:403});const categories=await prisma.category.findMany({where:{isActive:true},orderBy:{name:"asc"}});return NextResponse.json({categories});}
export async function POST(request:NextRequest){const user=await getCurrentUser();if(!user)return NextResponse.json({message:"يجب تسجيل الدخول."},{status:401});if(!["SUPER_ADMIN","STORE_MANAGER"].includes(user.role))return NextResponse.json({message:"غير مصرح."},{status:403});const parsed=z.object({name:z.string().trim().min(2).max(60),color:z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#f47721")}).safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({message:"اكتب اسم القسم واختر لونًا صحيحًا."},{status:400});try{const category=await prisma.category.create({data:parsed.data});return NextResponse.json({category},{status:201});}catch{return NextResponse.json({message:"اسم القسم مستخدم بالفعل."},{status:409});}}
