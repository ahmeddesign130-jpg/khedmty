"use client";
import {useMemo,useState} from "react";
import { Icon } from "@/components/ui/icon";
function Eye({visible}:{visible:boolean}){return visible?<Icon name="eyeOff" size={20} aria-hidden="true" />:<Icon name="eye" size={20} aria-hidden="true" />;}
export function ForgotPasswordNewForm(){
 const [password,setPassword]=useState("");const [confirm,setConfirm]=useState("");const [show,setShow]=useState(false);const [showConfirm,setShowConfirm]=useState(false);
 const rules=useMemo(()=>({length:password.length>=10&&password.length<=72,upper:/[A-Z]/.test(password),lower:/[a-z]/.test(password),number:/[0-9]/.test(password),symbol:/[^A-Za-z0-9]/.test(password)}),[password]);
 const valid=Object.values(rules).every(Boolean),matches=confirm.length>0&&password===confirm;
 const rule=(ok:boolean,label:string)=><span className={ok?"text-emerald-600":"text-slate-500"}>{ok?"✓":"•"} {label}</span>;
 return <form action="/api/auth/forgot-password/reset" method="POST" className="mt-6 space-y-4">
 <label className="block text-sm font-semibold">New password<span className="relative mt-2 block"><input name="password" type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" required maxLength={72} dir="ltr" className="w-full rounded-xl border p-3 pe-12 text-left"/><button type="button" onClick={()=>setShow(v=>!v)} aria-label={show?"Hide password":"Show password"} className="password-eye"><Eye visible={show}/></button></span></label>
 <div aria-live="polite" className="grid grid-cols-2 gap-1 text-xs">{rule(rules.length,"At least 10 characters")}{rule(rules.upper,"An upper and a lower case letter")}{rule(rules.lower,"An upper and a lower case letter")}{rule(rules.number,"The passwords match or do not match")}{rule(rules.symbol,"A symbol such as # or *")}</div>
 <label className="block text-sm font-semibold">Confirm the password<span className="relative mt-2 block"><input name="confirmPassword" type={showConfirm?"text":"password"} value={confirm} onChange={e=>setConfirm(e.target.value)} autoComplete="new-password" required maxLength={72} dir="ltr" className="w-full rounded-xl border p-3 pe-12 text-left"/><button type="button" onClick={()=>setShowConfirm(v=>!v)} aria-label={showConfirm?"Hide password":"Show password"} className="absolute inset-y-0 right-2 my-auto h-9 w-9 text-slate-500"><Eye visible={showConfirm}/></button></span></label>
 {confirm.length>0&&<p className={matches?"text-center text-xs text-emerald-600":"text-center text-xs text-red-600"}>{matches?"The passwords match":"The passwords do not match"}</p>}
 <button disabled={!valid||!matches} className="w-full rounded-xl bg-orange-500 p-3 font-semibold text-white disabled:opacity-50">Save the new password</button></form>;
}
