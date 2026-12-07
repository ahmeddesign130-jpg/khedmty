"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

type Message={role:"user"|"assistant";content:string};
export function KhedmtyAssistant(){
  const [open,setOpen]=useState(false);
  const [input,setInput]=useState("");
  const [busy,setBusy]=useState(false);
  const [messages,setMessages]=useState<Message[]>([
    {role:"assistant",content:"أهلًا بيك في خِدمتي 👋 أنا مساعدك الإرشادي المجاني. اسألني عن التسجيل أو الدفع أو متابعة الطلب."}
  ]);
  const endRef=useRef<HTMLDivElement|null>(null);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"});},[messages,open]);
  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const content=input.trim();if(!content||busy)return;
    const next=[...messages,{role:"user" as const,content}];
    setMessages(next);setInput("");setBusy(true);
    try{
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({messages:next.slice(-10)})});
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.message||"المساعد غير متاح الآن.");
      setMessages(current=>[...current,{role:"assistant",content:String(data.reply)}]);
    }catch(error){
      setMessages(current=>[...current,{role:"assistant",content:error instanceof Error?error.message:"حصلت مشكلة في الاتصال."}]);
    }finally{setBusy(false);}
  }
  return <div className="fixed bottom-4 right-4 z-[90]" dir="rtl">
    {open&&<section aria-label="مساعد خِدمتي" className="mb-3 flex h-[min(70vh,520px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <header className="flex items-center justify-between bg-[#14213d] px-4 py-3 text-white">
        <button type="button" onClick={()=>setOpen(false)} aria-label="إغلاق المساعد" title="إغلاق المساعد" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 text-2xl leading-none text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">×</button>
        <div className="text-right"><p className="font-black">مساعد خِدمتي الذكي</p><p className="text-xs text-slate-200">مساعدة مجانية حول المنصة</p></div>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3">
        {messages.map((message,index)=><div key={index} className={message.role==="user"?"mr-8 rounded-2xl rounded-bl-sm bg-orange-500 p-3 text-sm leading-7 text-white":"ml-5 rounded-2xl rounded-br-sm border border-slate-200 bg-white p-3 text-sm leading-7 text-slate-800"}>{message.content}</div>)}
        {busy&&<p className="ml-5 rounded-xl bg-white p-3 text-xs text-slate-500">المساعد بيكتب الرد...</p>}
        <div ref={endRef}/>
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-slate-200 bg-white p-3">
        <input value={input} onChange={e=>setInput(e.target.value)} maxLength={2000} placeholder="اكتب سؤالك هنا..." aria-label="رسالتك للمساعد" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-orange-400"/>
        <button type="submit" disabled={busy||!input.trim()} className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-black text-white disabled:opacity-50">إرسال</button>
      </form>
      <p className="px-3 pb-2 text-center text-[10px] text-slate-400">لا ترسل كلمات مرور أو أكواد تحقق أو بيانات هوية.</p>
    </section>}
    <button type="button" onClick={()=>setOpen(value=>!value)} aria-label={open?"إغلاق المساعد الذكي":"افتح المساعد الذكي"} className="flex h-14 items-center gap-2 rounded-full bg-orange-500 px-5 font-black text-white shadow-lg shadow-orange-900/20 transition hover:scale-[1.03]">
      <span aria-hidden="true" className="text-xl">✦</span><span>{open?"إغلاق":"اسأل خِدمتي"}</span>
    </button>
  </div>;
}
