import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
import {getCurrentUser} from "@/lib/auth";
import {buildAuditRecord} from "@/lib/pos-audit.mjs";
export const dynamic="force-dynamic";
export async function GET(){const user=await getCurrentUser();if(!user)return NextResponse.json({message:"يجب تسجيل الدخول."},{status:401});if(!["SUPER_ADMIN","STORE_MANAGER","CASHIER"].includes(user.role))return NextResponse.json({message:"غير مصرح."},{status:403});const categories=await prisma.category.findMany({where:{isActive:true},orderBy:{name:"asc"}});return NextResponse.json({categories});}
export async function POST(request:NextRequest){const user=await getCurrentUser();if(!user)return NextResponse.json({message:"يجب تسجيل الدخول."},{status:401});if(!["SUPER_ADMIN","STORE_MANAGER"].includes(user.role))return NextResponse.json({message:"غير مصرح."},{status:403});const parsed=z.object({name:z.string().trim().min(2).max(60),color:z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#0F5132")}).safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({message:"اكتب اسم القسم واختر لونًا صحيحًا."},{status:400});try{const category=await prisma.$transaction(async tx=>{const created=await tx.category.create({data:parsed.data});await tx.auditLog.create({data:buildAuditRecord({action:"POS_CATEGORY_CREATED",actorId:user.id,targetType:"CATEGORY",targetId:created.id,details:{name:created.name,color:created.color}})});return created;});return NextResponse.json({category},{status:201});}catch(error){
    // Only a unique violation is a name conflict. Anything else is a real failure
    // and must say so: reporting every error as "the name is taken" made a broken
    // insert look like the merchant's mistake.
    const code = typeof error === "object" && error !== null && "code" in error ? String((error as {code?: unknown}).code) : "";
    if (code === "P2002") return NextResponse.json({message:"اسم القسم مستخدم بالفعل."},{status:409});
    console.error("[pos-categories] create_failed",{code,errorName:error instanceof Error?error.name:"UnknownError"});
    const detail = error instanceof Error ? error.message.split("\n").slice(-1)[0] : "تعذر إنشاء القسم.";
    return NextResponse.json({message:`تعذر إنشاء القسم: ${detail}`},{status:500});
  }}
