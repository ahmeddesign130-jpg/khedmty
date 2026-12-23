import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decryptProviderApplication } from "@/lib/provider-application";
import { createStorageDownload } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ProviderVerificationReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "SUPER_ADMIN") redirect("/login");
  const { id } = await params;
  const provider = await prisma.user.findFirst({
    where: { id, OR: [{ role: "PROVIDER", status: "PENDING" }, { role: "CUSTOMER", status: "ACTIVE" }] },
    select: { id: true, email: true, displayName: true, createdAt: true },
  });
  if (!provider) notFound();

  const submission = await prisma.auditLog.findFirst({
    where: { targetId: id, action: "PROVIDER_APPLICATION_SUBMITTED" },
    orderBy: { createdAt: "desc" }, select: { details: true, createdAt: true },
  });
  const latestReview = await prisma.auditLog.findFirst({
    where: { targetId: id, action: { in: ["PROVIDER_APPLICATION_REJECTED", "PROVIDER_APPLICATION_APPROVED"] } },
    orderBy: { createdAt: "desc" }, select: { createdAt: true },
  });
  if (!submission || (latestReview && latestReview.createdAt > submission.createdAt)) notFound();
  const data = submission.details ? decryptProviderApplication(submission.details) : null;
  if (!data) return <main dir="ltr" className="min-h-screen bg-slate-50 p-6"><section className="mx-auto max-w-3xl rounded-2xl bg-white p-7">The request could not be read safely. Nothing was changed on the account.</section></main>;

  const frontPath = data.idFrontPath?.startsWith(id + "/verification/") ? data.idFrontPath : null;
  const backPath = data.idBackPath?.startsWith(id + "/verification/") ? data.idBackPath : null;
  const [frontUrl, backUrl] = await Promise.all([
    frontPath ? createStorageDownload("provider-verification", frontPath, 300) : Promise.resolve(null),
    backPath ? createStorageDownload("provider-verification", backPath, 300) : Promise.resolve(null),
  ]);

  return <main dir="ltr" className="min-h-screen bg-slate-50 p-5 md:p-8">
    <section className="mx-auto max-w-4xl">
      <Link href="/admin/providers" className="font-bold text-orange-600">← Back to provider review</Link>
      <h1 className="mt-5 text-3xl font-black text-[#14213d]">Provider file</h1>
      <p className="mt-2 text-sm leading-7 text-slate-600">Review the account details and the ID photos. The links are temporary and only the authorised admin sees them. The full national number is not kept.</p>
      <article className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-black">{data.fullName || provider.displayName}</h2>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <p><b>Email:</b> {provider.email}</p>
          <p><b>Phone:</b> <span dir="ltr">{data.phone}</span></p>
          <p><b>Date of birth:</b> {data.dateOfBirth || "Not available"}</p>

          <p className="text-xs text-slate-500 sm:col-span-2">Request sent: {submission.createdAt.toLocaleString("en-GB")}</p>
        </div>
      </article>
      <section className="mt-5 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-black text-[#14213d]">ID photos, private to the team</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div><p className="mb-2 font-bold">Front</p>{frontUrl ? <a href={frontUrl} target="_blank" rel="noreferrer"><img src={frontUrl} alt="The front of the ID card" className="w-full rounded-xl border border-slate-200 object-contain"/></a> : <p className="text-sm text-red-700">The front image is not available.</p>}</div>
          <div><p className="mb-2 font-bold">Back</p>{backUrl ? <a href={backUrl} target="_blank" rel="noreferrer"><img src={backUrl} alt="The back of the ID card" className="w-full rounded-xl border border-slate-200 object-contain"/></a> : <p className="text-sm text-red-700">The back image is not available.</p>}</div>
        </div>
        <p className="mt-4 text-xs leading-6 text-slate-500">The images are kept in private storage and shown through temporary links to the admin only.</p>
      </section>
      <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-900">The accept or reject decision is made on the provider review page. Write the reason when you reject, so the applicant knows what to change.</div>
      <Link href="/admin/providers" className="mt-5 inline-flex rounded-xl bg-orange-500 px-6 py-3 font-black text-white">Back to the request list</Link>
    </section>
  </main>;
}
