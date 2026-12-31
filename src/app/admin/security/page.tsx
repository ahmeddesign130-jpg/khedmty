import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { SecurityScanner } from "@/components/admin-security-scanner";

export const metadata = { title: "Security centre | Togarya" };

export default async function AdminSecurityPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN" || user.status !== "ACTIVE") redirect("/account");

  return (
    <Shell nav={adminNav} user={{ name: user.displayName || "Owner", role: "Platform owner" }} searchPlaceholder="Search the console">
      <div className="mx-auto max-w-5xl pt-4">
        <header className="rounded-3xl bg-[#14213d] p-6 text-white sm:p-8">
          <p className="text-sm font-bold text-orange-300">Owner only</p>
          <h1 className="mt-2 text-2xl font-black sm:text-3xl">Security centre</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-200">A safe security check of Togarya, with a clear report of findings, severity levels and what to do about each.</p>
        </header>
        <SecurityScanner />
        <p className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-950">This version runs a passive, low-impact check of the site security headers only. It does not exploit anything, guess passwords or disrupt service, and it never scans a domain outside Togarya.</p>
      </div>
    </Shell>
  );
}
