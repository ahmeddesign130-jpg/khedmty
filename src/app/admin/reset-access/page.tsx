import Link from "next/link";
import { PasswordInput } from "@/components/password-input";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin sign-in recovery | Togarya",
  robots: { index: false, follow: false },
};

export default async function AdminResetAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  return (
    <main dir="ltr" className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#eef1f7] via-[#f8f9fc] to-orange-50 px-5 py-10">
      <section className="w-full max-w-md rounded-[28px] border border-white bg-white p-7 shadow-xl shadow-slate-900/5 md:p-10">
        <Link href="/" className="block text-center text-3xl font-black text-orange-600">Togarya</Link>
        <h1 className="mt-8 text-center text-2xl font-black text-[#14213d]">Admin sign-in recovery</h1>
        <p className="mt-3 text-center text-sm leading-7 text-slate-500">This page only resets the password of the primary admin account.</p>
        {params.status === "success" && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm font-bold text-green-700">Password updated. You can sign in now.</p>}
        {params.status === "invalid" && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">The security key is wrong or not set.</p>}
        {params.status === "password" && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">The password must be at least 12 characters.</p>}
        {params.status === "account" && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">No active admin account was found with this email.</p>}
        {params.status === "error" && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-700">Something went wrong. Try again later.</p>}
        <form action="/api/auth/admin-reset" method="POST" className="mt-7 space-y-5">
          <div>
            <label htmlFor="resetToken" className="mb-2 block text-sm font-bold text-slate-700">Security key</label>
            <PasswordInput id="resetToken" name="resetToken" autoComplete="off" minLength={32} className="w-full rounded-xl border border-slate-200 px-4 py-3.5"/>
          </div>
          <div>
            <label htmlFor="newPassword" className="mb-2 block text-sm font-bold text-slate-700">New password</label>
            <PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" minLength={12} maxLength={72} className="w-full rounded-xl border border-slate-200 px-4 py-3.5"/>
            <p className="mt-2 text-xs text-slate-500">At least 12 characters. Use a strong, unique password.</p>
          </div>
          <button type="submit" className="w-full rounded-xl bg-orange-500 px-5 py-4 font-black text-white shadow-lg shadow-orange-500/20 hover:bg-orange-600">Update the password</button>
        </form>
        <Link href="/login" className="mt-6 block text-center text-sm font-bold text-slate-500">Back to sign in</Link>
      </section>
    </main>
  );
}
