"use client";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
type Props={id:string;name:string;autoComplete?:string;required?:boolean;minLength?:number;maxLength?:number;placeholder?:string;className?:string};
export function PasswordInput({id,name,autoComplete="current-password",required=true,minLength,maxLength=72,placeholder,className=""}:Props){
 const [visible,setVisible]=useState(false);
 return <span className="relative block">
  <input id={id} name={name} type={visible?"text":"password"} autoComplete={autoComplete} required={required} minLength={minLength} maxLength={maxLength} placeholder={placeholder} dir="ltr" className={className+" pe-12 text-left"}/>
  <button type="button" onClick={()=>setVisible(v=>!v)} aria-label={visible?"إخفاء كلمة المرور":"إظهار كلمة المرور"} className="absolute inset-y-0 right-2 my-auto flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100" title={visible?"إخفاء كلمة المرور":"إظهار كلمة المرور"}>
   {visible?<Icon name="eyeOff" size={20} aria-hidden="true" />:<Icon name="eye" size={20} aria-hidden="true" />}
  </button>
 </span>;
}
