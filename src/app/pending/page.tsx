import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ProviderVerificationForm from "./ProviderVerificationForm";

export const dynamic = "force-dynamic";

export default async function PendingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "SUPER_ADMIN") redirect("/admin");
  if (user.role !== "PROVIDER") redirect("/account");
  if (user.status === "ACTIVE") redirect("/provider");
  const latest = await prisma.auditLog.findFirst({
    where: { targetId: user.id, action: { in: ["PROVIDER_APPLICATION_SUBMITTED", "PROVIDER_APPLICATION_REJECTED", "PROVIDER_APPLICATION_APPROVED"] } },
    orderBy: { createdAt: "desc" }, select: { action: true, details: true, createdAt: true },
  });
  const isPending = latest?.action === "PROVIDER_APPLICATION_SUBMITTED";
  const rejection = latest?.action === "PROVIDER_APPLICATION_REJECTED" ? latest.details : null;

  return <main dir="ltr" className="flex min-h-screen items-center justify-center bg-[#f7f8fa] px-4 py-10">
    <section className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-lg sm:p-9">
      <div className="mb-6 rounded-2xl bg-slate-50 p-4">
        <p className="mb-3 text-center text-sm font-black text-[#14213d]">The steps to create a provider account</p>
        <div className="grid grid-cols-4 gap-2 text-center text-[11px] font-bold sm:text-xs">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800">1<br/>Create the account</div>
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800">2<br/>Email code</div>
          <div className={`rounded-xl p-2 ${isPending ? "bg-emerald-100 text-emerald-800" : "bg-orange-100 text-orange-800"}`}>3<br/>Your details</div>
          <div className={`rounded-xl p-2 ${isPending ? "bg-orange-100 text-orange-800" : "bg-slate-200 text-slate-500"}`}>4<br/>The team decides</div>
        </div>
      </div>
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 text-3xl font-black text-orange-500">{isPending ? "✓" : "3"}</div>
      <h1 className="mt-6 text-center text-2xl font-black text-[#14213d]">{isPending ? "Your details are confirmed and the request is sent" : "Step 3: the provider details"}</h1>
      <p className="mt-3 text-center leading-8 text-slate-600">{isPending ? "Your request arrived. You do not need to sign in again or create another account. The admin reviews your details and decides." : "Complete your details here right after confirming the email code, without signing in again. Once confirmed they go to the team."}</p>
      {rejection && <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm leading-7 text-red-800"><b>The previous request was rejected.</b><p>Reason for rejection: {rejection}</p></div>}
      {isPending ? <div className="mt-6 rounded-xl bg-amber-50 p-4 text-center font-bold text-amber-900">Your request is received. Wait for the admin decision; your work samples are not shown to customers while it is under review.</div> : <ProviderVerificationForm/>}
      <div className="mt-7 text-center"><Link href="/" className="font-bold text-orange-600">Back to home</Link></div>
    </section>
  </main>;
}
