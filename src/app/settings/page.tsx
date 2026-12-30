import Link from "next/link";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UiIcon } from "@/components/ui-icon";
import { AppearanceLanguageControls } from "@/components/appearance-language-controls";
import { PersonIdentityForm } from "@/components/person-identity-form";
import { PasswordChangeFields } from "@/components/password-change-fields";
import { PasskeyManager } from "@/components/passkey-manager";
import { homeForRole, roleLabel } from "@/lib/role-label";
import { cookies } from "next/headers";

export const metadata = {
  title: "Settings | Togarya",
  description: "The account details, the password, the identity documents and the site language.",
  robots: { index: false, follow: false },
};

async function changePassword(formData: FormData) {
  "use server";
  const session = await getCurrentUser();
  if (!session || session.status !== "ACTIVE") redirect("/login");
  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  // Keep password-change rules consistent with registration: 10–72 characters.
  const validPassword = newPassword.length >= 10 && newPassword.length <= 72;
  if (!validPassword || newPassword !== confirmPassword) redirect("/settings?error=password_invalid");
  const account = await prisma.user.findUnique({ where: { id: session.id }, select: { passwordHash: true } });
  if (!account || !(await bcrypt.compare(currentPassword, account.passwordHash))) redirect("/settings?error=password_current");
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: session.id }, data: { passwordHash } });
  redirect("/settings?success=password");
}

async function updateProfile(formData: FormData) {
  "use server";
  const session = await getCurrentUser();
  if (!session || session.status !== "ACTIVE") redirect("/login");
  const displayName = String(formData.get("displayName") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const bio = String(formData.get("bio") || "").trim();
  const skills = String(formData.get("skills") || "").split(",").map((item) => item.trim()).filter(Boolean).slice(0, 10);
  if (displayName.length < 2 || displayName.length > 70 || phone.length > 30 || bio.length > 600 || skills.some((item) => item.length > 40)) redirect("/settings?error=invalid_profile");
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: session.id }, data: { displayName } });
    await tx.profile.upsert({
      where: { userId: session.id },
      update: { displayName, phone: phone || null, bio: bio || null, skills },
      create: { userId: session.id, displayName, phone: phone || null, bio: bio || null, skills },
    });
  });
  revalidatePath("/settings");
  revalidatePath("/account");
  revalidatePath("/provider");
  redirect("/settings?success=profile");
}


async function requestAccountDeletion(formData: FormData) {
  "use server";
  const session = await getCurrentUser();
  if (!session || session.status !== "ACTIVE" || session.role !== "CUSTOMER") redirect("/login");
  const confirmation = String(formData.get("confirmation") || "").trim();
  if (confirmation !== "Delete my account") redirect("/settings?error=delete_confirmation");
  const activeOrders = await prisma.order.count({
    where: { customerId: session.id, status: { notIn: ["COMPLETED", "CANCELLED", "REJECTED"] } },
  });
  if (activeOrders > 0) redirect("/settings?error=delete_active_orders");
  const previous = await prisma.auditLog.findFirst({
    where: { targetId: session.id, action: "ACCOUNT_DELETION_REQUESTED" },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (previous) redirect("/settings?success=delete_pending");
  await prisma.auditLog.create({
    data: { actorId: session.id, targetId: session.id, action: "ACCOUNT_DELETION_REQUESTED", details: "The customer asked to delete the account; it needs the team to review it and confirm there are no money obligations or disputes." },
  });
  revalidatePath("/settings");
  redirect("/settings?success=delete_pending");
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  const params = await searchParams;
  const session = await getCurrentUser();
  if (!session) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { email: true, displayName: true, role: true, idSubmittedAt: true, idVerifiedAt: true, profile: { select: { phone: true, bio: true, skills: true } } },
  });
  if (!user) redirect("/login");

  const home = homeForRole(user.role);
  const locale = (await cookies()).get("tg-locale")?.value === "ar" ? "ar" : "en";

  return <main dir="ltr" className="khedmty-settings-page min-h-screen bg-[#f7f8fa]">
    <header className="bg-white shadow-sm">
      <div className="settings-head mx-auto flex max-w-4xl items-center justify-between px-5 py-5">
        <Link href="/" className="text-2xl font-black text-orange-500">Togarya</Link>
        <Link href={home.href} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 font-bold text-[#14213d]"><UiIcon name="arrow-left" size={18}/> {home.label}</Link>
      </div>
    </header>
    <section className="mx-auto max-w-4xl px-5 py-10">
      {params.success === "profile" && <p role="status" className="mb-5 rounded-xl bg-green-50 p-4 font-bold text-green-700">Account details saved.</p>}
      {params.success === "password" && <p role="status" className="mb-5 rounded-xl bg-green-50 p-4 font-bold text-green-700">Password changed.</p>}
      {params.error === "password_invalid" && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 font-bold text-red-700">Check that both passwords match and the new one is at least 10 characters.</p>}
      {params.error === "password_current" && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 font-bold text-red-700">The current password is incorrect.</p>}
      {params.error === "invalid_profile" && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 font-bold text-red-700">Check what you entered and try again.</p>}
      {params.error === "delete_confirmation" && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 font-bold text-red-700">Type &quot;Delete my account&quot; exactly to confirm the request.</p>}
      {params.error === "delete_active_orders" && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 font-bold text-red-700">The account cannot be deleted before active orders finish and any obligations are settled.</p>}
      {params.success === "delete_pending" && <p role="status" className="mb-5 rounded-xl bg-amber-50 p-4 font-bold text-amber-900">Your deletion request is recorded for review. The account stays until the team reviews it and confirms the obligations are settled.</p>}
      <div className="rounded-3xl bg-[#14213d] p-7 text-white shadow-lg">
        <span className="ui-icon-tile ui-icon-tile-dark"><UiIcon name="settings" size={28}/></span>
        <p className="mt-4 text-orange-300">Control your preferences</p>
        <h1 className="mt-2 text-3xl font-black">Settings</h1>
        <p className="mt-3 leading-8 text-slate-300">Account settings and the site language in one place.</p>
      </div>
      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <span className="ui-icon-tile"><UiIcon name="user-cog" size={26}/></span>
          <h2 className="mt-4 text-xl font-black text-[#14213d]">Account settings</h2>
          <p className="mt-2 text-sm leading-7 text-slate-500">The details on the account right now.</p>
          <div className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3"><span className="block text-xs text-slate-500">Name</span><strong className="mt-1 block">{user.displayName}</strong></div>
            <div className="rounded-xl bg-slate-50 p-3"><span className="block text-xs text-slate-500">Email</span><strong dir="ltr" className="mt-1 block text-left">{user.email}</strong></div>
            <div className="rounded-xl bg-slate-50 p-3"><span className="block text-xs text-slate-500">Account type</span><strong className="mt-1 block">{roleLabel(user.role)}</strong></div>
          </div>
        </section>
      </div>
      <section className="mt-7 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <span className="ui-icon-tile"><UiIcon name="user-cog" size={26}/></span>
        <h2 className="mt-4 text-xl font-black text-[#14213d]">Edit the account details</h2>
        <p className="mt-2 text-sm leading-7 text-slate-500">Update the display name, the contact, the bio and the skills.</p>
        <form action={updateProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold text-slate-700">Display name
            <input name="displayName" required minLength={2} maxLength={70} defaultValue={user.displayName} className="mt-2 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-orange-500"/>
          </label>
          <label className="block text-sm font-bold text-slate-700">Phone or contact method
            <input name="phone" maxLength={30} defaultValue={user.profile?.phone || ""} dir="ltr" className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left outline-none focus:border-orange-500"/>
          </label>
          <label className="block text-sm font-bold text-slate-700 sm:col-span-2">About you
            <textarea name="bio" maxLength={600} rows={3} defaultValue={user.profile?.bio || ""} className="mt-2 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-orange-500"/>
          </label>
          <label className="block text-sm font-bold text-slate-700 sm:col-span-2">Skills (separated by commas)
            <input name="skills" maxLength={400} defaultValue={user.profile?.skills.join(", ") || ""} className="mt-2 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-orange-500"/>
          </label>
          <button type="submit" className="rounded-xl bg-orange-500 px-5 py-3.5 font-black text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600 sm:col-span-2">Save the account details</button>
        </form>
      </section>
      <section className="mt-7 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <span className="ui-icon-tile"><UiIcon name="shield" size={26}/></span>
        <h2 className="settings-password-title mt-4 inline-flex rounded-xl bg-[#14213d] px-4 py-2 text-xl font-black text-white">Change the password</h2>
        <p className="mt-2 text-base font-semibold leading-8 text-slate-700">Use a strong password of at least 10 characters.</p>
        <PasswordChangeFields action={changePassword}/>
      </section>

      {user.role === "CUSTOMER" && <section className="mt-7 rounded-2xl border border-orange-200 bg-white p-6 shadow-sm">
        <span className="ui-icon-tile"><UiIcon name="briefcase" size={26}/></span>
        <h2 className="mt-4 text-xl font-black text-[#14213d]">Change the account type</h2>
        <p className="mt-2 text-base font-semibold leading-8 text-slate-700">You can apply to join as a service provider and offer your services on the platform. The account stays a customer account until the team reviews and approves the request.</p>
        <Link href="/provider/apply" className="settings-provider-cta mt-5 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-xl bg-orange-500 px-6 py-4 text-lg font-black text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600 sm:w-auto"><UiIcon name="briefcase" size={22}/> I want to become a service provider <UiIcon name="arrow-left" size={20}/></Link>
      </section>}
      {user.role === "CUSTOMER" && <section className="mt-7 rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <span className="ui-icon-tile"><UiIcon name="user" size={26}/></span>
        <h2 className="mt-4 text-xl font-black text-red-700">Delete the account</h2>
        <p className="mt-2 text-sm leading-7 text-slate-600">This sends a deletion request to the team. Order and payment records are not deleted automatically, and active orders and disputes have to be settled first.</p>
        <form action={requestAccountDeletion} className="mt-4 space-y-3">
          <label className="block text-sm font-bold text-slate-700">Type &quot;Delete my account&quot; to confirm the request
            <input name="confirmation" required autoComplete="off" placeholder="Delete my account" className="mt-2 w-full rounded-xl border border-slate-200 p-3"/>
          </label>
          <button type="submit" className="min-h-12 rounded-xl bg-red-600 px-5 py-3 font-black text-white">Send the deletion request</button>
        </form>
      </section>}
      {user.role !== "SUPER_ADMIN" && (
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <span className="ui-icon-tile"><UiIcon name="shield" size={26} /></span>
          <h2 className="mt-4 text-xl font-black text-[#14213d]">Identity documents</h2>
          <p className="mt-2 text-sm leading-7 text-slate-500">
            Your national ID and a selfie. The team reads them by eye against each other, and every time one is opened it is written to the log.
          </p>
          <div className="mt-5">
            <PersonIdentityForm submitted={Boolean(user.idSubmittedAt)} verified={Boolean(user.idVerifiedAt)} locale={locale} />
          </div>
        </section>
      )}

      <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="ui-icon-tile"><UiIcon name="log-out" size={26}/></span>
        <h2 className="mt-4 text-xl font-black text-[#14213d]">Sign out</h2>
        <p className="mt-2 text-sm leading-7 text-slate-500">Closes your session on this device and returns you to the homepage as a guest; you can sign in again at any time.</p>
        <form action="/api/auth/logout" method="POST" className="mt-4">
          <button type="submit" className="min-h-12 w-full rounded-xl bg-[#14213d] px-6 py-3.5 font-black text-white transition hover:bg-[#1f3157] sm:w-auto">Sign out of the account</button>
        </form>
      </section>
      <PasskeyManager />
      <div className="mt-5"><AppearanceLanguageControls userId={session.id} /></div>
    </section>
  </main>;
}
