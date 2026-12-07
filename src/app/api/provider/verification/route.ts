import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptProviderApplication, decryptProviderApplication } from "@/lib/provider-application";
import { createStorageDownload, storageReady } from "@/lib/storage";

export const dynamic = "force-dynamic";
function eligible(user: {role:string;status:string}|null): user is {role:string;status:string} {
  return !!user && ((user.role==="PROVIDER"&&user.status==="PENDING")||(user.role==="CUSTOMER"&&user.status==="ACTIVE"));
}
function ownedIdPath(path:string,userId:string,side:"front"|"back") {
  return path.startsWith(userId+"/verification/") && path.length<=500 && !path.includes("..") &&
    new RegExp("-"+side+"\\.(jpg|jpeg|png|webp)$","i").test(path);
}
async function latestDraft(userId:string) {
  return prisma.auditLog.findFirst({where:{targetId:userId,action:"PROVIDER_APPLICATION_DRAFT_SAVED"},orderBy:{createdAt:"desc"},select:{id:true,details:true}});
}

export async function GET() {
  try {
    const user=await getCurrentUser();
    if(!eligible(user))return NextResponse.json({message:"غير مصرح."},{status:403});
    const latest=await latestDraft(user.id);
    return NextResponse.json({draft:latest?.details?decryptProviderApplication(latest.details):null});
  } catch(error) {
    console.error("PROVIDER_DRAFT_LOAD_ERROR",error);
    return NextResponse.json({message:"تعذر تحميل البيانات المحفوظة."},{status:500});
  }
}

export async function PUT(request:NextRequest) {
  try {
    const user=await getCurrentUser();
    if(!eligible(user))return NextResponse.json({message:"غير مصرح."},{status:403});
    const body=await request.json();
    const fullName=String(body.fullName||"").trim().slice(0,100);
    const phone=String(body.phone||"").trim().slice(0,30);
    const dateOfBirth=String(body.dateOfBirth||"").slice(0,10);
    const idFrontPath=String(body.idFrontPath||"").slice(0,500);
    const idBackPath=String(body.idBackPath||"").slice(0,500);
    if((idFrontPath&&!ownedIdPath(idFrontPath,user.id,"front"))||(idBackPath&&!ownedIdPath(idBackPath,user.id,"back")))
      return NextResponse.json({message:"مسارات صور البطاقة غير صالحة."},{status:400});
    const previous=await latestDraft(user.id);
    const old=previous?.details?decryptProviderApplication(previous.details):null;
    const encrypted=encryptProviderApplication({
      fullName:fullName||old?.fullName||"",phone:phone||old?.phone||"",nationalId:"",
      profession:"",experience:"",bio:"",dateOfBirth:dateOfBirth||old?.dateOfBirth||"",
      idFrontPath:idFrontPath||old?.idFrontPath,idBackPath:idBackPath||old?.idBackPath,
    });
    if(previous)await prisma.auditLog.update({where:{id:previous.id},data:{actorId:user.id,details:encrypted}});
    else await prisma.auditLog.create({data:{actorId:user.id,targetId:user.id,action:"PROVIDER_APPLICATION_DRAFT_SAVED",details:encrypted}});
    return NextResponse.json({success:true});
  } catch(error) {
    console.error("PROVIDER_DRAFT_SAVE_ERROR",error);
    return NextResponse.json({message:"تعذر حفظ المسودة حاليًا."},{status:500});
  }
}

export async function POST(request:NextRequest) {
  try {
    const user=await getCurrentUser();
    if(!eligible(user))return NextResponse.json({message:"استكمال طلب الانضمام متاح للحسابات المؤهلة فقط."},{status:403});
    const body=await request.json();
    const fullName=String(body.fullName||"").trim();
    const phone=String(body.phone||"").trim();
    const nationalId=String(body.nationalId||"").replace(/\\D/g,"");
    const dateOfBirth=String(body.dateOfBirth||"").trim();
    const idFrontPath=String(body.idFrontPath||"");
    const idBackPath=String(body.idBackPath||"");
    const birthMatch=/^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(dateOfBirth);
    const year=nationalId.length===14&&["2","3"].includes(nationalId[0])?(nationalId[0]==="2"?1900:2000)+Number(nationalId.slice(1,3)):0;
    const month=Number(nationalId.slice(3,5)),day=Number(nationalId.slice(5,7));
    const idDate=year?new Date(year,month-1,day):null;
    const validIdDate=!!idDate&&idDate.getFullYear()===year&&idDate.getMonth()===month-1&&idDate.getDate()===day;
    const validBirth=!!birthMatch&&!!validIdDate&&dateOfBirth===`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`&&new Date(dateOfBirth).getTime()<Date.now();
    if(fullName.length<3||fullName.length>100||!/^01[0125][0-9]{8}$/.test(phone)||!validBirth||
       !ownedIdPath(idFrontPath,user.id,"front")||!ownedIdPath(idBackPath,user.id,"back"))
      return NextResponse.json({message:"راجع الاسم ورقم الهاتف والرقم القومي وارفع وجهي البطاقة بوضوح."},{status:400});
    const latest=await prisma.auditLog.findFirst({where:{targetId:user.id,action:{in:["PROVIDER_APPLICATION_SUBMITTED","PROVIDER_APPLICATION_REJECTED","PROVIDER_APPLICATION_APPROVED"]}},orderBy:{createdAt:"desc"},select:{action:true}});
    if(latest?.action==="PROVIDER_APPLICATION_SUBMITTED")return NextResponse.json({message:"طلبك قيد المراجعة بالفعل."},{status:409});
    if(!storageReady())return NextResponse.json({message:"التخزين الخاص غير متاح حاليًا. حاول لاحقًا."},{status:503});
    const [front,back]=await Promise.all([
      createStorageDownload("provider-verification",idFrontPath,300),
      createStorageDownload("provider-verification",idBackPath,300),
    ]);
    if(!front||!back)return NextResponse.json({message:"تعذر العثور على صور البطاقة في التخزين الخاص. أعد رفع الصورتين."},{status:400});
    const encrypted=encryptProviderApplication({
      fullName,phone,nationalId:"",profession:"",experience:"",bio:"",dateOfBirth,idFrontPath,idBackPath,
    });
    await prisma.auditLog.create({data:{actorId:user.id,targetId:user.id,action:"PROVIDER_APPLICATION_SUBMITTED",details:encrypted}});
    return NextResponse.json({success:true,message:"تم إرسال طلبك وصور البطاقة السرية للإدارة للمراجعة."},{status:201});
  } catch(error) {
    console.error("PROVIDER_APPLICATION_SUBMIT_ERROR",error);
    return NextResponse.json({message:"تعذر إرسال طلب الانضمام حاليًا."},{status:500});
  }
}
