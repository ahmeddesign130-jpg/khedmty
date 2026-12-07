import Link from "next/link";
export const metadata = { title: "العمولات والرسوم | خِدمتي", description: "شرح عمولة الوساطة وتقسيمها في منصة خِدمتي." };
export default function PricingPage() {
 return <main dir="rtl" className="min-h-screen bg-[#f6f7fb] px-4 py-10 text-[#14213d]"><article className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 md:p-10">
 <Link href="/" className="text-sm font-semibold text-orange-700">العودة للرئيسية</Link><h1 className="mt-5 text-2xl font-bold">العمولات والرسوم</h1>
 <p className="mt-4 text-sm leading-8 text-slate-700">يحدد الوسيط عمولته قبل قبول طلب الوساطة. يجب أن تظهر قيمة العمولة للعميل بوضوح ويوافق عليها قبل بدء العملية.</p>
 <section className="mt-6 rounded-2xl border border-orange-200 bg-orange-50 p-5"><h2 className="font-bold">تقسيم عمولة الوساطة</h2><p className="mt-3 text-sm leading-8">تُقسم العمولة المتفق عليها بالتساوي: 50% للوسيط و50% للمنصة. مثال: إذا كانت العمولة 100 جنيه، يحصل الوسيط على 50 جنيهًا وتحصل خِدمتي على 50 جنيهًا.</p></section>
 <p className="mt-5 text-sm leading-8 text-slate-600">هذه القواعد تصف سياسة العمولة المقصودة في المنصة، ولا تعني أن خِدمتي تحتفظ بأموال العملاء أو تقدم حساب ضمان. لا تكتمل أي عملية بمجرد رفع صورة إيصال؛ يلزم تحقق مستقل ووسيلة تشغيل مالية مرخصة قبل تنفيذ التسويات.</p>
 </article></main>;
}
