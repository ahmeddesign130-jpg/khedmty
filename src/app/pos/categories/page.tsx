import {redirect} from "next/navigation";
import {getCurrentUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {PosCategoryManager} from "@/components/pos-category-manager";
export const dynamic="force-dynamic";
export default async function PosCategoriesPage(){const user=await getCurrentUser();if(!user)redirect("/login");if(!["SUPER_ADMIN","STORE_MANAGER"].includes(user.role))redirect("/pos/sales");let categories:{id:string;name:string;color:string;productCount:number}[]=[];
  let loadError="";
  try{
    const rows=await prisma.category.findMany({where:{isActive:true},orderBy:{name:"asc"}});
    const counts=await prisma.product.groupBy({by:["categoryId"],where:{categoryId:{not:null}},_count:{_all:true}});
    const totals=new Map(counts.filter(r=>r.categoryId).map(r=>[r.categoryId as string,r._count._all]));
    categories=rows.map(r=>({id:r.id,name:r.name,color:r.color,productCount:totals.get(r.id)??0}));
  }catch(error){
    // The screen is where a merchant files products; it should still open and say
    // what went wrong instead of handing the person an error page.
    loadError=error instanceof Error?`${error.name}: ${error.message}`:"Could not load the categories.";
    console.error("[pos-categories] load_failed",{errorName:error instanceof Error?error.name:"UnknownError"});
  }return <main dir="ltr" className="min-h-screen bg-[#f5f7fb] px-3 pb-10 pt-20 text-[#14213d] sm:px-5 sm:pt-24"><div className="mx-auto max-w-4xl"><h1 className="text-2xl font-black">Product categories</h1><p className="mt-2 text-sm text-slate-500">Sort products into clear categories to make selling and searching easier.</p><div className="mt-5"><PosCategoryManager/></div><section className="mt-5 rounded-2xl border bg-white"><h2 className="border-b p-4 font-black">Current categories</h2>{loadError?<p className="p-6 text-sm font-bold text-red-700" dir="ltr">{loadError}</p>:categories.length?categories.map(c=><div key={c.id} className="flex items-center justify-between border-b p-4"><div className="flex items-center gap-3"><span className="h-4 w-4 rounded-full" style={{backgroundColor:c.color}}/><b>{c.name}</b></div><span className="text-xs text-slate-500">{c.productCount} products</span></div>):<p className="p-8 text-center text-sm text-slate-500">No categories yet.</p>}</section></div></main>}
