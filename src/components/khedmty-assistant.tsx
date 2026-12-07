"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

type Message={role:"user"|"assistant";content:string};
export function KhedmtyAssistant(){
  const [input,setInput]=useState("");
  const [busy,setBusy]=useState(false);
  const [messages,setMessages]=useState<Message[]>([
    {role:"assistant",content:"أهلًا بيك في خِدمتي 👋 أنا مساعدك الإرشادي المجاني. اسألني عن التسجيل أو الدفع أو متابعة الطلب."}
  ]);
  const endRef=useRef<HTMLDivElement|null>(null);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"});},[messages]);
  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const content=input.trim();if(!content||busy)return;
    const next=[...messages,{role:"user" as const,content}];
    setMessages(next);setInput("");setBusy(true);
    try{
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next.slice(-10)})});
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.message||"المساعد غير متاح الآن.");
      setMessages(current=>[...current,{role:"assistant",content:String(data.reply)}]);
    }catch(error){
      setMessages(current=>[...current,{role:"assistant",content:error instanceof Error?error.message:"حصلت مشكلة في الاتصال."}]);
    }finally{setBusy(false);}
  }
  return <main dir="rtl" className="min-h-[calc(100dvh-68px)] bg-[#f5f7fb] px-4 pb-10 pt-24 text-[#14213d]">
    <section className="mx-auto flex min-h-[min(760px,calc(100dvh-130px))] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center gap-3 bg-[#14213d] px-5 py-5 text-white">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-500 text-2xl">✦</span>
        <div className="text-right"><h1 className="font-black">مساعد خِدمتي الذكي</h1><p className="mt-1 text-xs text-slate-200">مساعدة مجانية حول المنصة</p></div>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 sm:p-6">
        {messages.map((message,index)=><div key={index} className={message.role==="user"?"mr-6 rounded-2xl rounded-bl-sm bg-orange-500 p-3 text-sm leading-7 text-white sm:mr-16":"ml-4 rounded-2xl rounded-br-sm border border-slate-200 bg-white p-3 text-sm leading-7 text-slate-800 sm:ml-12"}>{message.content}</div>)}
        {busy&&<p className="ml-4 rounded-xl bg-white p-3 text-xs text-slate-500">المساعد بيكتب الرد...</p>}
        <div ref={endRef}/>
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-slate-200 bg-white p-3 sm:p-4">
        <input value={input} onChange={e=>setInput(e.target.value)} maxLength={2000} placeholder="اكتب سؤالك هنا..." aria-label="رسالتك للمساعد" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-orange-400"/>
        <button type="submit" disabled={busy||!input.trim()} className="rounded-xl bg-orange-500 px-5 py-3 text-sm font-black text-white disabled:opacity-50">إرسال</button>
      </form>
      <p className="px-3 pb-3 text-center text-[11px] text-slate-400">لا ترسل كلمات مرور أو أكواد تحقق أو بيانات هوية أو تحويلات مالية حساسة.</p>
    </section>
  </main>;
}
