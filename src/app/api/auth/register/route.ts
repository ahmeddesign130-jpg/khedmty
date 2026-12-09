import { createHash, randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { sendKhedmtyCode } from "@/lib/email";
export const dynamic = "force-dynamic";
function red(req:NextRequest,path:string){return NextResponse.redirect(new URL(path,req.url),303);}
function hashOtp(id:string,code:string){return createHash("sha256").update(`${process.env.AUTH_SECRET||"khedmty"}:${id}:${code}`).digest("hex");}
export async function POST(req:NextRequest){
 try{
 const form=await req.formData(), displayName=String(form.get("displayName")||"").trim(),email=String(form.get("email")||"").trim().toLowerCase(),phone=String(form.get("phone")||"").trim(),address=String(form.get("address")||"").trim(),birth=String(form.get("dateOfBirth")||"").trim(),password=String(form.get("password")||""),requestedRole=String(form.get("role")||"CUSTOMER");
 const dateOfBirth=/^\d{4}-\d{2}-\d{2}$/.test(birth)?new Date(birth+"T00:00:00.000Z"):new Date("invalid");
 if(form.get("termsAccepted")!=="yes")return red(req,"/register?error=terms_required");
 if(displayName.length<2||displayName.length>70||email.length<5||email.length>254||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return red(req,"/register?error=invalid");
 if(!/^01[0125]\d{8}$/.test(phone))return red(req,"/register?error=phone");
 if(address.length<5||address.length>250)return red(req,"/register?error=address");
 if(Number.isNaN(dateOfBirth.getTime())||dateOfBirth.toISOString().slice(0,10)!==birth||dateOfBirth>new Date())return red(req,"/register?error=birth_date");
 if(!(password.length>=10&&password.length<=72&&/[A-Z]/.test(password)&&/[a-z]/.test(password)&&/\d/.test(password)&&/[^A-Za-z0-9]/.test(password)))return red(req,"/register?error=password_policy");
 if(!["CUSTOMER","PROVIDER"].includes(requestedRole))return red(req,"/register?error=role");
 if(await prisma.user.findUnique({where:{email},select:{id:true}}))return red(req,"/register?error=exists");
 const user=await prisma.user.create({data:{displayName,email,passwordHash:await bcrypt.hash(password,12),role:requestedRole as "CUSTOMER"|"PROVIDER",status:"PENDING",termsAcceptedAt:new Date(),termsVersion:"2026-11-22",profile:{create:{phone,address,dateOfBirth}}},select:{id:true}});
 const code=String(randomInt(100000,1000000));
 await prisma.emailOtp.create({data:{userId:user.id,codeHash:hashOtp(user.id,code),expiresAt:new Date(Date.now()+120000),lastSentAt:new Date()}});
 try{await sendKhedmtyCode(email,code,"registration");}catch(e){console.error("Registration email OTP failed:",e instanceof Error?e.name:"UnknownError");return red(req,`/verify-email?email=${encodeURIComponent(email)}&error=send`);}
 return red(req,`/verify-email?email=${encodeURIComponent(email)}`);
 }catch(e){console.error("Registration error:",e instanceof Error?e.name:"UnknownError");const code=e&&typeof e==="object"&&"code"in e?String((e as {code?:unknown}).code):"";return red(req,code==="P2022"||code==="P2021"?"/register?error=database":"/register?error=email_send");}
}