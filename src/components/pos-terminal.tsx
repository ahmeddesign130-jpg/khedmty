"use client";
import { useEffect, useMemo, useState } from "react";

type Product = { id:string; sku:string; barcode:string|null; name:string; unit:string; salePrice:number; stockQuantity:number; minStock:number; category?:{name:string}|null };
type CartLine = { product:Product; quantity:number };
const money=(value:number)=>new Intl.NumberFormat("ar-EG",{style:"currency",currency:"EGP",maximumFractionDigits:0}).format(value);

export function PosTerminal({hasOpenSession}:{hasOpenSession:boolean}){
 const [products,setProducts]=useState<Product[]>([]);
 const [taxRate,setTaxRate]=useState(0);
 const [query,setQuery]=useState("");
 const [cart,setCart]=useState<CartLine[]>([]);
 const [discount,setDiscount]=useState("0");
 const [paid,setPaid]=useState("");
 const [method,setMethod]=useState("CASH");
 const [customerName,setCustomerName]=useState("");
 const [customerPhone,setCustomerPhone]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [invoice,setInvoice]=useState<{invoiceNo:string;subtotal:number;discount:number;tax:number;total:number;paid:number;changeAmount:number;customerName:string;items:{name:string;sku:string;quantity:number;unitPrice:number;lineTotal:number}[]}|null>(null);
 useEffect(()=>{let cancelled=false;const q=query.trim();fetch(q?"/api/pos/products?q="+encodeURIComponent(q):"/api/pos/products").then(r=>r.json()).then(d=>{if(cancelled)return;setProducts(Array.isArray(d.products)?d.products:[]);setTaxRate(Number(d.settings?.taxRate)||0);}).catch(()=>{if(!cancelled)setError("تعذر تحميل المنتجات.");});return()=>{cancelled=true;};},[query]);
 const filtered=useMemo(()=>{const q=query.trim().toLowerCase();return products.filter(p=>!q||[p.name,p.sku,p.barcode||""].some(v=>v.toLowerCase().includes(q))).slice(0,30);},[products,query]);
 const subtotal=cart.reduce((sum,line)=>sum+line.product.salePrice*line.quantity,0);
 const discountValue=Math.max(0,Number(discount)||0);
 const tax=Math.round(Math.max(0,subtotal-discountValue)*taxRate/100);
 const total=Math.max(0,subtotal-discountValue)+tax;
 const paidValue=Math.max(0,Number(paid)||0);
 const change=Math.max(0,paidValue-total);
 function add(product:Product){if(product.stockQuantity<=0)return;setCart(current=>{const found=current.find(x=>x.product.id===product.id);if(found){if(found.quantity>=product.stockQuantity)return current;return current.map(x=>x.product.id===product.id?{...x,quantity:x.quantity+1}:x);}return [...current,{product,quantity:1}];});}
 function setQty(id:string,qty:number){setCart(current=>current.map(line=>line.product.id===id?{...line,quantity:Math.max(0,Math.min(qty,line.product.stockQuantity))}:line).filter(line=>line.quantity>0));}
 async function checkout(){setError("");if(!hasOpenSession){setError("افتح وردية الكاشير أولًا.");return;}if(!cart.length){setError("أضف منتجًا واحدًا على الأقل.");return;}if(paidValue<total){setError("المبلغ المدفوع أقل من إجمالي الفاتورة.");return;}setBusy(true);try{const response=await fetch("/api/pos/sales",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items:cart.map(x=>({productId:x.product.id,quantity:x.quantity})),discount:discountValue,paid:paidValue,method,customerName,customerPhone})});const data=await response.json();if(!response.ok)throw new Error(data.message||"تعذر إتمام البيع.");setInvoice({...data.sale,tax,customerName,items:cart.map(line=>({name:line.product.name,sku:line.product.sku,quantity:line.quantity,unitPrice:line.product.salePrice,lineTotal:line.product.salePrice*line.quantity}))});setCart([]);setDiscount("0");setPaid("");setCustomerName("");setCustomerPhone("");const fresh=await fetch("/api/pos/products").then(r=>r.json());setProducts(fresh.products||[]);}catch(e){setError(e instanceof Error?e.message:"حصل خطأ أثناء البيع.");}finally{setBusy(false);}}
 if(invoice)return <section className="pos-print-receipt mx-auto max-w-xl rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-sm"><div className="text-4xl">🧾</div><h2 className="mt-2 text-xl font-black">خِدمتي POS</h2><p className="mt-1 text-xs text-slate-500">فاتورة بيع</p><p className="mt-3 text-lg font-black">{invoice.invoiceNo}</p><p className="mt-1 text-xs text-slate-500">{new Date().toLocaleString("ar-EG")}</p>{invoice.customerName&&<p className="mt-2 text-sm">العميل: {invoice.customerName}</p>}<div className="my-5 border-y border-dashed py-3 text-right"><div className="mb-2 grid grid-cols-[1fr_auto_auto] gap-2 text-[11px] font-bold text-slate-500"><span>الصنف</span><span>الكمية</span><span>الإجمالي</span></div>{invoice.items.map((item,i)=><div key={i} className="grid grid-cols-[1fr_auto_auto] gap-2 border-t border-slate-100 py-2 text-xs"><span>{item.name}<small className="block text-slate-400">{item.sku} · {money(item.unitPrice)} للوحدة</small></span><b>{item.quantity}</b><b>{money(item.lineTotal)}</b></div>)}</div><div className="space-y-2 text-right text-sm"><div className="flex justify-between"><span>الإجمالي قبل الخصم</span><b>{money(invoice.subtotal)}</b></div><div className="flex justify-between"><span>الخصم</span><b>{money(invoice.discount)}</b></div><div className="flex justify-between"><span>الضريبة</span><b>{money(invoice.tax)}</b></div><div className="flex justify-between border-t pt-3 text-base font-black"><span>الإجمالي</span><b>{money(invoice.total)}</b></div><div className="flex justify-between"><span>المدفوع</span><b>{money(invoice.paid)}</b></div><div className="flex justify-between"><span>الباقي للعميل</span><b className="text-emerald-700">{money(invoice.changeAmount)}</b></div></div><p className="mt-5 text-xs text-slate-500">شكرًا لزيارتكم</p><div className="pos-print-actions mt-5 flex gap-2"><button onClick={()=>window.print()} className="flex-1 rounded-xl border border-slate-200 px-4 py-3 font-bold">طباعة الفاتورة</button><button onClick={()=>setInvoice(null)} className="flex-1 rounded-xl bg-orange-600 px-4 py-3 font-bold text-white">عملية بيع جديدة</button></div></section>;
 return <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
  <section className="rounded-2xl border border-slate-200 bg-white p-4">
   <div className="flex flex-col gap-3 sm:flex-row"><input autoFocus value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&filtered[0]){add(filtered[0]);setQuery("");}}} placeholder="ابحث بالاسم أو امسح الباركود..." className="min-h-12 flex-1 rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-orange-400"/><span className="self-center text-xs text-slate-500">{products.length} منتج متاح</span></div>
   <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">{filtered.map(product=><button key={product.id} type="button" onClick={()=>add(product)} disabled={product.stockQuantity<=0} className="rounded-xl border border-slate-200 p-3 text-right transition hover:border-orange-300 hover:bg-orange-50 disabled:opacity-40"><span className="block truncate text-sm font-extrabold">{product.name}</span><span className="mt-1 block text-xs text-slate-500">{product.sku}</span><span className="mt-3 block text-base font-black text-orange-700">{money(product.salePrice)}</span><span className="mt-1 block text-[11px] text-slate-500">المتاح: {product.stockQuantity} {product.unit}</span></button>)}</div>
   {!filtered.length&&<p className="py-12 text-center text-sm text-slate-500">لا توجد منتجات مطابقة للبحث.</p>}
  </section>
  <section className="h-fit rounded-2xl border border-slate-200 bg-white p-4">
   <div className="flex items-center justify-between"><h2 className="text-lg font-black">الفاتورة الحالية</h2><button onClick={()=>setCart([])} className="text-xs font-bold text-red-600">إفراغ السلة</button></div>
   <div className="mt-3 max-h-[310px] space-y-2 overflow-y-auto">{cart.map(line=><div key={line.product.id} className="rounded-xl bg-slate-50 p-3"><div className="flex justify-between gap-2"><b className="min-w-0 truncate text-sm">{line.product.name}</b><b className="shrink-0 text-sm">{money(line.product.salePrice*line.quantity)}</b></div><div className="mt-2 flex items-center justify-between"><span className="text-xs text-slate-500">{money(line.product.salePrice)} / {line.product.unit}</span><div className="flex items-center gap-2"><button onClick={()=>setQty(line.product.id,line.quantity-1)} className="h-8 w-8 rounded-lg border bg-white font-black">−</button><span className="min-w-5 text-center text-sm font-bold">{line.quantity}</span><button onClick={()=>setQty(line.product.id,line.quantity+1)} className="h-8 w-8 rounded-lg border bg-white font-black">＋</button></div></div></div>)}</div>
   {!cart.length&&<p className="rounded-xl bg-slate-50 p-7 text-center text-sm text-slate-500">اختار المنتجات لإضافتها للفاتورة.</p>}
   <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">{!hasOpenSession&&<div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800">لا توجد وردية مفتوحة. <a href="/pos/cash" className="underline">افتح الوردية الآن</a> لتسجيل المبيعات.</div>}
    <input value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="اسم العميل (اختياري)" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"/>
    <input value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} placeholder="رقم العميل (اختياري)" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"/>
    <div className="flex items-center gap-3"><label className="w-20 text-xs font-bold text-slate-600">الخصم</label><input type="number" min="0" max={subtotal} value={discount} onChange={e=>setDiscount(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"/></div>
    <div className="flex justify-between text-sm"><span>الإجمالي قبل الخصم</span><b>{money(subtotal)}</b></div><div className="flex justify-between text-sm"><span>الضريبة ({taxRate}%)</span><b>{money(tax)}</b></div><div className="flex justify-between text-lg font-black"><span>المطلوب</span><b className="text-orange-700">{money(total)}</b></div>
    <select value={method} onChange={e=>setMethod(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"><option value="CASH">نقدي</option><option value="CARD">بطاقة بنكية</option><option value="WALLET">محفظة إلكترونية</option><option value="INSTAPAY">إنستا باي</option></select>
    <input type="number" min="0" value={paid} onChange={e=>setPaid(e.target.value)} placeholder="المبلغ المستلم بالجنيه" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm"/>
    {paid!==""&&<div className="flex justify-between rounded-xl bg-emerald-50 p-3 text-sm"><span>الباقي للعميل</span><b className="text-emerald-700">{money(change)}</b></div>}
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{error}</p>}
    <button disabled={busy||!hasOpenSession||!cart.length||paidValue<total} onClick={checkout} className="w-full rounded-xl bg-orange-600 px-4 py-3.5 text-sm font-black text-white disabled:opacity-50">{busy?"جارٍ تسجيل البيع...":"تأكيد البيع وإصدار الفاتورة"}</button>
   </div>
  </section>
 </div>;
}
