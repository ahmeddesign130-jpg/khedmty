import { NextResponse } from "next/server";
export async function POST(){return NextResponse.json({message:"إنشاء الحسابات متاح لمدير المتجر فقط من لوحة الموظفين."},{status:410});}
