"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";

type Draft = { fullName?: string; phone?: string; dateOfBirth?: string; idFrontPath?: string; idBackPath?: string };

export default function ProviderVerificationForm() {
  const [nationalId,setNationalId]=useState("");
  const [dateOfBirth,setDateOfBirth]=useState("");
  const [frontPath,setFrontPath]=useState("");
  const [backPath,setBackPath]=useState("");
  const [busy,setBusy]=useState(false);
  const [uploading,setUploading]=useState<"front"|"back"|null>(null);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("يتم حفظ بياناتك تلقائيًا.");
  const [submitted,setSubmitted]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const frontGalleryRef=useRef<HTMLInputElement>(null);
  const frontCameraRef=useRef<HTMLInputElement>(null);
  const backGalleryRef=useRef<HTMLInputElement>(null);
  const backCameraRef=useRef<HTMLInputElement>(null);

  useEffect(()=>{
    let active=true;
    fetch("/api/provider/verification",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{
      if(!active||!data?.draft)return;
      const d=data.draft as Draft;
      const form=document.getElementById("provider-verification-form") as HTMLFormElement|null;
      if(form){
        const name=form.elements.namedItem("fullName") as HTMLInputElement|null;
        const phone=form.elements.namedItem("phone") as HTMLInputElement|null;
        if(name&&d.fullName)name.value=d.fullName;
        if(phone&&d.phone)phone.value=d.phone;
      }
      if(d.dateOfBirth)setDateOfBirth(d.dateOfBirth);
      if(d.idFrontPath)setFrontPath(d.idFrontPath);
      if(d.idBackPath)setBackPath(d.idBackPath);
      setNotice("استعدنا بياناتك المحفوظة. أعد إدخال الرقم القومي عند الإرسال لأمانك.");
    }).catch(()=>setNotice("اكتب بياناتك وسيتم حفظها تلقائيًا.")).finally(()=>{if(active){}});
    return ()=>{active=false;if(timer.current)clearTimeout(timer.current)};
  },[]);

  function extractBirthDate(value:string){
    const digits=value.replace(/\D/g,"").slice(0,14);setNationalId(digits);setDateOfBirth("");
    if(digits.length!==14||!["2","3"].includes(digits[0]))return;
    const year=(digits[0]==="2"?1900:2000)+Number(digits.slice(1,3));
    const month=Number(digits.slice(3,5)),day=Number(digits.slice(5,7));
    const date=new Date(year,month-1,day);
    if(date.getFullYear()===year&&date.getMonth()===month-1&&date.getDate()===day&&date.getTime()<Date.now())
      setDateOfBirth(`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`);
  }

  async function saveDraft(overrides?:{front?:string;back?:string}){
    const form=document.getElementById("provider-verification-form") as HTMLFormElement|null;
    if(!form)return;
    const fd=new FormData(form);
    const fullName=String(fd.get("fullName")||"").trim(),phone=String(fd.get("phone")||"").trim();
    if(!fullName&&!phone&&!frontPath&&!backPath)return;
    try{
      const r=await fetch("/api/provider/verification",{method:"PUT",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({fullName,phone,dateOfBirth,idFrontPath:overrides?.front??frontPath,idBackPath:overrides?.back??backPath})});
      if(!r.ok)throw new Error();
      setNotice("تم حفظ بياناتك تلقائيًا بأمان.");
    }catch{setNotice("تعذر حفظ المسودة مؤقتًا؛ يمكنك المحاولة مرة أخرى.");}
  }

  async function uploadFile(file:File,side:"front"|"back"){
    if(file.size>8*1024*1024)throw new Error("حجم الصورة يجب ألا يتجاوز 8 MB.");
    if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("الصيغ المسموحة JPG وPNG وWEBP فقط.");
    const signedResponse=await fetch("/api/uploads/sign",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({kind:"provider-verification",side,name:file.name,mimeType:file.type,size:file.size})});
    const signed=await signedResponse.json().catch(()=>null);
    if(!signedResponse.ok||typeof signed?.uploadUrl!=="string"||typeof signed?.objectPath!=="string")
      throw new Error(signed?.message||"تعذر تجهيز رفع الصورة.");
    const uploaded=await fetch(signed.uploadUrl,{method:"PUT",headers:{"Content-Type":file.type,"x-upsert":"false"},body:file,cache:"no-store"});
    if(!uploaded.ok)throw new Error("فشل رفع الصورة إلى التخزين الخاص.");
    if(side==="front")setFrontPath(signed.objectPath);else setBackPath(signed.objectPath);
    setNotice(side==="front"?"تم رفع صورة الوجه الأمامي.":"تم رفع صورة الوجه الخلفي.");
    return signed.objectPath;
  }

  async function handleFile(event:ChangeEvent<HTMLInputElement>,side:"front"|"back"){
    const file=event.target.files?.[0];if(!file)return;
    setError("");setUploading(side);
    try{const path=await uploadFile(file,side);setTimeout(()=>void saveDraft(side==="front"?{front:path}:{back:path}),0);}
    catch(e){setError(e instanceof Error?e.message:"تعذر رفع الصورة.");}
    finally{setUploading(null);event.target.value="";}
  }

  function scheduleSave(){
    if(timer.current)clearTimeout(timer.current);
    timer.current=setTimeout(()=>void saveDraft(),700);
  }

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");
    const fd=new FormData(event.currentTarget);
    const fullName=String(fd.get("fullName")||"").trim(),phone=String(fd.get("phone")||"").trim();
    if(fullName.length<3){setError("اكتب اسمك بالكامل.");return;}
    if(!/^01[0125][0-9]{8}$/.test(phone)){setError("اكتب رقم هاتف مصري صحيحًا من 11 رقمًا.");return;}
    if(nationalId.length!==14||!dateOfBirth){setError("اكتب رقمًا قوميًّا مصريًا صحيحًا من 14 رقمًا.");return;}
    if(!frontPath||!backPath){setError("ارفع صورة البطاقة الأمامية والخلفية.");return;}
    setBusy(true);
    try{
      const r=await fetch("/api/provider/verification",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({fullName,phone,nationalId,dateOfBirth,idFrontPath:frontPath,idBackPath:backPath})});
      const data=await r.json().catch(()=>null);
      if(!r.ok)throw new Error(data?.message||"تعذر إرسال الطلب.");
      setSubmitted(true);
    }catch(e){setError(e instanceof Error?e.message:"حدث خطأ أثناء إرسال الطلب.");}
    finally{setBusy(false);}
  }

  if(submitted)return <section role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-3xl font-black text-emerald-700">✓</div>
    <h2 className="mt-4 text-xl font-black text-emerald-900">تم إرسال طلبك للإدارة</h2>
    <p className="mt-3 leading-8 text-emerald-800">تم استلام بياناتك وصور البطاقة للمراجعة السرية. لن يتم تفعيل حساب مقدم الخدمة إلا بعد موافقة الإدارة.</p>
  </section>;

  return <form id="provider-verification-form" onSubmit={submit} onChange={scheduleSave} className="mt-6 space-y-5">
    <section className="rounded-2xl border border-orange-100 bg-orange-50 p-4">
      <h2 className="font-black text-orange-900">استكمال طلب الانضمام كمقدم خدمة</h2>
      <p className="mt-2 text-sm leading-7 text-orange-800">المطلوب بيانات التواصل وصورتا البطاقة فقط. الصور محفوظة في مساحة خاصة ولا يطلع عليها إلا مسؤولو الإدارة المخوّلون.</p>
    </section>
    <section className="grid gap-4 rounded-2xl border border-slate-100 bg-white p-4 sm:p-5">
      <label className="text-sm font-bold text-slate-700">الاسم بالكامل
        <input name="fullName" required minLength={3} maxLength={100} autoComplete="name" className="mt-2 w-full rounded-xl border border-slate-200 p-3"/>
      </label>
      <label className="text-sm font-bold text-slate-700">رقم الهاتف
        <input name="phone" type="tel" inputMode="numeric" required pattern="01[0125][0-9]{8}" maxLength={11} dir="ltr" autoComplete="tel" placeholder="01xxxxxxxxx" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left"/>
      </label>
      <label className="text-sm font-bold text-slate-700">الرقم القومي (14 رقمًا)
        <input name="nationalId" value={nationalId} onChange={e=>extractBirthDate(e.target.value)} inputMode="numeric" autoComplete="off" maxLength={14} pattern="[23][0-9]{13}" dir="ltr" required className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left tracking-widest" placeholder="اكتب الرقم القومي"/>
        <span className="mt-1 block text-xs font-normal text-slate-500">نستخرج تاريخ الميلاد فقط ولا نحفظ الرقم القومي الكامل.</span>
      </label>
      <label className="text-sm font-bold text-slate-700">تاريخ الميلاد المستخرج تلقائيًا
        <input type="date" value={dateOfBirth} readOnly required className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3"/>
      </label>
    </section>
    <section className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 sm:p-5">
      <h3 className="font-black text-[#14213d]">صور البطاقة الشخصية</h3>
      <p className="text-sm leading-6 text-slate-500">ارفع صورة واضحة للوجهين، JPG أو PNG أو WEBP، بحد أقصى 8 ميجابايت للصورة.</p>
      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm font-bold text-slate-700">
        <p>صورة البطاقة الأمامية</p>
        <input ref={frontGalleryRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void handleFile(e,"front")} disabled={!!uploading||busy} className="sr-only" aria-label="اختيار صورة البطاقة الأمامية من المعرض"/>
        <input ref={frontCameraRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>void handleFile(e,"front")} disabled={!!uploading||busy} className="sr-only" aria-label="تصوير الوجه الأمامي للبطاقة بالكاميرا"/>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={()=>frontGalleryRef.current?.click()} disabled={!!uploading||busy} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 disabled:opacity-50">اختيار من الصور</button>
          <button type="button" onClick={()=>frontCameraRef.current?.click()} disabled={!!uploading||busy} className="min-h-11 rounded-xl bg-[#14213d] px-3 text-xs font-bold text-white disabled:opacity-50">فتح الكاميرا</button>
        </div>
        <span className="mt-2 block text-xs font-normal text-slate-500">{uploading==="front"?"جاري الرفع...":frontPath?"تم رفع الصورة الأمامية":"لم يتم رفع الصورة بعد"}</span>
      </div>
      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm font-bold text-slate-700">
        <p>صورة البطاقة الخلفية</p>
        <input ref={backGalleryRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void handleFile(e,"back")} disabled={!!uploading||busy} className="sr-only" aria-label="اختيار صورة البطاقة الخلفية من المعرض"/>
        <input ref={backCameraRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>void handleFile(e,"back")} disabled={!!uploading||busy} className="sr-only" aria-label="تصوير الوجه الخلفي للبطاقة بالكاميرا"/>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={()=>backGalleryRef.current?.click()} disabled={!!uploading||busy} className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 disabled:opacity-50">اختيار من الصور</button>
          <button type="button" onClick={()=>backCameraRef.current?.click()} disabled={!!uploading||busy} className="min-h-11 rounded-xl bg-[#14213d] px-3 text-xs font-bold text-white disabled:opacity-50">فتح الكاميرا</button>
        </div>
        <span className="mt-2 block text-xs font-normal text-slate-500">{uploading==="back"?"جاري الرفع...":backPath?"تم رفع الصورة الخلفية":"لم يتم رفع الصورة بعد"}</span>
      </div>
      <p className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900">تنبيه خصوصية: لا تظهر صور البطاقة للعملاء أو في الملف العام، ويُتاح الوصول إليها للإدارة فقط عبر روابط مؤقتة.</p>
    </section>
    <p role="status" aria-live="polite" className="rounded-xl bg-blue-50 p-3 text-sm text-blue-800">{notice}</p>
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
    <button type="submit" disabled={busy||!!uploading||!frontPath||!backPath} className="min-h-12 w-full rounded-xl bg-orange-500 px-6 py-3 font-black text-white disabled:opacity-50">{busy?"جاري إرسال الطلب...":"إرسال للمراجعة"}</button>
  </form>;
}
