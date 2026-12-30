"use client";
import {useEffect,useState} from "react";
import {NetworkLogo,type NetworkCode} from "@/components/network-logo";

const options:{code:NetworkCode;label:string}[]=[
 {code:"VODAFONE_CASH",label:"Vodafone Cash"},{code:"ETISALAT_CASH",label:"e& money"},{code:"ORANGE_CASH",label:"Orange Cash"},{code:"WE_PAY",label:"WE Pay"},{code:"INSTAPAY",label:"InstaPay"}
];
export default function WalletSettings(){
 const [company,setCompany]=useState<NetworkCode>("VODAFONE_CASH"),[number,setNumber]=useState(""),[balance,setBalance]=useState(""),[reserved,setReserved]=useState(0),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{fetch("/api/provider/wallet",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{if(!d?.wallet)return;setCompany(d.wallet.receivingCompany||"VODAFONE_CASH");setNumber(d.wallet.receivingNumber||"");setBalance(String(d.wallet.availableBalance||0));setReserved(d.wallet.reservedBalance||0);}).catch(()=>setMessage("Could not load the balance details."));},[]);
 async function save(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage("");try{const r=await fetch("/api/provider/wallet",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({receivingCompany:company,receivingNumber:number,availableBalance:Number(balance)})});const d=await r.json();if(!r.ok)throw new Error(d.message||"Could not save.");setMessage("Receiving details and balance saved.");}catch(err){setMessage(err instanceof Error?err.message:"Something went wrong.");}finally{setBusy(false);}}
 return <form onSubmit={save} className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
 <div><h2 className="text-lg font-black text-[#14213d]">Receiving details and balance</h2><p className="mt-1 text-sm leading-6 text-slate-500">Update the company, the wallet number and the balance you have. The receiving number is only shown to the customer after the order is accepted.</p></div>
 <label className="block text-sm font-bold">Company or receiving method<select value={company} onChange={e=>setCompany(e.target.value as NetworkCode)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3">{options.map(o=><option key={o.code} value={o.code}>{o.label}</option>)}</select><div className="mt-3 flex items-center gap-3"><NetworkLogo code={company} size={42}/><span className="text-sm text-slate-500">The chosen brand</span></div></label>
 <label className="block text-sm font-bold">Wallet number or receiving account<input value={number} onChange={e=>setNumber(e.target.value)} required minLength={5} maxLength={80} dir="ltr" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left" placeholder="Phone number or InstaPay account"/></label>
 <label className="block text-sm font-bold">Total balance you hold (pounds)<input type="number" value={balance} onChange={e=>setBalance(e.target.value)} required min="0" max="100000000" step="1" className="mt-2 w-full rounded-xl border border-slate-200 p-3" /></label>
 <p className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900">The balance you enter is your own statement of what is available; it is not read or verified by the wallet company.</p>
 <div className="rounded-xl bg-slate-50 p-4 text-sm"><p>Held for accepted orders: <b>{reserved.toLocaleString("en-US")} EGP</b></p><p className="mt-1">Available to bid right now: <b>{Math.max(0,Number(balance||0)-reserved).toLocaleString("en-US")} EGP</b></p></div>
 {message&&<p role="status" className="rounded-xl bg-blue-50 p-3 text-sm text-blue-800">{message}</p>}
 <button disabled={busy} className="w-full rounded-xl bg-orange-500 px-5 py-3 font-black text-white disabled:opacity-50">{busy?"Saving...":"Save the details"}</button>
 </form>;
}
