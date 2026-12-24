"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SERVICE_CATEGORIES, SERVICE_CATEGORY_NAMES } from "@/lib/service-categories";
import { uploadFile } from "@/lib/upload-client";

type UploadedMedia = { url: string; type: "image" | "video" };
export default function ServiceCreateForm() {
 const router=useRouter();
 const [files,setFiles]=useState<File[]>([]);
 const [category,setCategory]=useState<string>(SERVICE_CATEGORY_NAMES[0]);
 const [requirements,setRequirements]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [progress,setProgress]=useState("");
 const subcategories=(SERVICE_CATEGORIES as Record<string,readonly string[]>)[category]||[];
 async function upload(file:File):Promise<UploadedMedia>{
  const storedUrl=await uploadFile(file,"service","File");
  return {url:storedUrl,type:file.type.startsWith("video/")?"video":"image"};
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setError("");
  if(files.length>8){setError("At most 8 files can be uploaded.");return;}
  setBusy(true);
  try{
   const formElement=event.currentTarget;const form=new FormData(formElement);const media:UploadedMedia[]=[];
   for(let i=0;i<files.length;i++){setProgress(`Uploading file ${i+1} of ${files.length}...`);media.push(await upload(files[i]));}
   setProgress("Sending the service for review...");
   const response=await fetch("/api/services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    title:String(form.get("title")||""),description:String(form.get("description")||""),category,
    subcategory:String(form.get("subcategory")||""),requirements:requirements.split("\n").map(x=>x.trim()).filter(Boolean),
    price:Number(form.get("price")),mediaUrls:media.map(x=>x.url)
   })});
   const data=await response.json();if(!response.ok)throw new Error(data.message||"Could not create the service.");
   formElement.reset();setFiles([]);setRequirements("");setProgress("The service was sent for review.");router.refresh();
  }catch(e){setError(e instanceof Error?e.message:"Something unexpected went wrong.");}
  finally{setBusy(false);}
 }
 return <form aria-labelledby="new-service-heading" onSubmit={submit} className="mt-7 space-y-4 rounded-2xl bg-white p-6 shadow-sm">
  <h2 id="new-service-heading" className="text-xl font-black">Add a new service</h2>
  <label className="block text-sm font-bold">Service title<input name="title" required minLength={5} maxLength={120} className="mt-2 w-full rounded-xl border p-3"/></label>
  <label className="block text-sm font-bold">Main field<select value={category} onChange={e=>setCategory(e.target.value)} className="mt-2 w-full rounded-xl border bg-white p-3">{SERVICE_CATEGORY_NAMES.map(name=><option key={name} value={name}>{name}</option>)}</select></label>
  <label className="block text-sm font-bold">Speciality<select name="subcategory" required className="mt-2 w-full rounded-xl border bg-white p-3">{subcategories.map(name=><option key={name} value={name}>{name}</option>)}</select></label>
  <label className="block text-sm font-bold">Service description<textarea name="description" required minLength={20} maxLength={5000} rows={5} className="mt-2 w-full rounded-xl border p-3"/></label>
  <label className="block text-sm font-bold">What the provider needs from the customer<textarea value={requirements} onChange={e=>setRequirements(e.target.value)} rows={4} maxLength={1800} placeholder="One requirement per line, for example: website copy, logo and colours, product photos" className="mt-2 w-full rounded-xl border p-3"/></label>
  <p className="text-xs leading-6 text-slate-500">Write what the customer needs to prepare the order. These requirements appear on the service page before buying.</p>
  <label className="block text-sm font-bold">Price suggested by the provider (EGP)<input name="price" type="number" min="1" step="1" required className="mt-2 w-full rounded-xl border p-3"/></label>
  <label htmlFor="service-media" className="block text-sm font-bold">Service photos and videos</label><input id="service-media" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" multiple onChange={e=>setFiles(Array.from(e.target.files||[]))} className="mt-2 block w-full rounded-xl border p-3 text-sm"/>
  <p className="text-xs leading-6 text-slate-500">Up to 8 files. Images up to 8 MB and video up to 40 MB each. Formats: JPG, PNG, WEBP, MP4, WEBM and MOV.</p>
  {files.length>0&&<p className="text-sm font-bold text-slate-600">{files.length} files chosen</p>}
  {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
  {progress&&<p role="status" aria-live="polite" className="rounded-xl bg-blue-50 p-3 text-sm font-bold text-blue-700">{progress}</p>}
  <button type="submit" disabled={busy||files.length>8} className="w-full rounded-xl bg-orange-500 p-4 font-black text-white disabled:opacity-50">{busy?"Please wait...":"Send the service for review"}</button>
  <p className="text-xs leading-6 text-slate-500">This is a suggested price for review only; the admin sets the final customer price when the service is approved.</p>
 </form>;
}