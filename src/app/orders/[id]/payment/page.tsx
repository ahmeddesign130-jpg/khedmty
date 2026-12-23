import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PaymentSubmissionForm from "./PaymentSubmissionForm";

export const dynamic = "force-dynamic";

export default async function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "CUSTOMER" || user.status !== "ACTIVE") redirect("/account");

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { payments: { orderBy: { createdAt: "desc" } } },
  });
  if (!order || order.customerId !== user.id) notFound();
  if (order.status !== "PENDING_PAYMENT") redirect(`/orders/${order.id}`);

  // One receiving wallet for the platform. Customers may transfer from any bank,
  // wallet, or supported transfer app; the destination remains this wallet.
  const walletNumber = process.env.PAYMENT_WALLET_NUMBER || process.env.ETISALAT_CASH_NUMBER || "";
  const walletReady = Boolean(walletNumber.trim());

  return (
    <main dir="ltr" className="min-h-screen bg-[#f5f6f8]">
      <header className="bg-[#14213d] px-5 py-5 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link href="/" className="text-2xl font-black text-orange-400">Togarya</Link>
          <Link href={`/orders/${order.id}`} className="font-bold">Order details</Link>
        </div>
      </header>
      <section className="mx-auto max-w-3xl px-5 py-10">
        <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm md:p-9">
          <p className="text-sm font-bold text-orange-600">The last step to send your order</p>
          <h1 className="mt-2 text-2xl font-black text-[#14213d]">Payment and transfer proof</h1>
          <p className="mt-3 leading-7 text-slate-600">
            Transfer from any bank, wallet or transfer app you use to the Togarya wallet shown below,
            then upload a photo of the transfer receipt. The order only starts after the team reviews it and confirms the full amount arrived.
          </p>

          <div className="mt-7 rounded-2xl bg-[#14213d] p-6 text-white">
            <p className="text-sm text-slate-300">Order number</p>
            <p className="mt-2 text-xl font-black" dir="ltr">{order.orderNo}</p>
            <p className="mt-5 text-sm text-slate-300">Amount to transfer</p>
            <p className="mt-2 text-3xl font-black text-orange-400">{order.total.toLocaleString("en-US")} EGP</p>
          </div>

          <div className="mt-6 rounded-2xl border border-orange-100 bg-orange-50/60 p-5">
            <div className="flex items-center gap-3">
              <span className="ui-icon-tile"><span aria-hidden="true">◈</span></span>
              <div>
                <h2 className="font-black text-[#14213d]">Togarya receiving wallet</h2>
                <p className="mt-1 text-sm text-slate-600">Transfer to this number from any transfer method you have</p>
              </div>
            </div>
            {walletReady ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-100 bg-white p-4">
                <strong className="text-2xl font-black tracking-wider text-[#14213d]" dir="ltr">{walletNumber}</strong>
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-white p-4 text-sm font-bold text-orange-800">
                The receiving wallet number is not set yet. We will not show an unverified number; please contact the team.
              </p>
            )}
            <p className="mt-3 text-xs leading-6 text-slate-500">The wallet owner name is not shown. Check the number and the amount before confirming the transfer.</p>
          </div>

          {walletReady ? (
            <PaymentSubmissionForm orderId={order.id} amount={order.total} />
          ) : (
            <p className="mt-6 rounded-xl bg-orange-50 p-4 text-sm font-bold text-orange-800">Sending payment proof is paused until the team adds the wallet number.</p>
          )}
        </div>
      </section>
    </main>
  );
}
