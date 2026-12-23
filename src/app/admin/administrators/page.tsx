import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/admin";
import { guardUserMutation } from "@/lib/owner-protection";
import { recordAudit } from "@/lib/audit";
import { isOwnerRecord } from "@/lib/owner-guard.mjs";
import { ADMIN_PERMISSIONS, normalisePermissions, resolveOwnerEmails } from "@/lib/admin-access.mjs";
import { rateLimit } from "@/lib/rate-limit.mjs";
import { sameOrigin, mutationBudgetKey } from "@/lib/request-guard.mjs";
import { Shell } from "@/components/ui/shell";
import { adminNav } from "@/lib/admin-nav";
import { Alert, Button, Card, CardHead, Chip, EmptyState, PageTitle } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/pos-time.mjs";

export const dynamic = "force-dynamic";

/* Admins and their sections.
 *
 * The owner is an address: his row is shown here and refused by the server
 * whatever the form posts. Everyone else with the admin role is an ordinary
 * admin who can be given sections, have them changed, or be removed. Every
 * change is written to the audit log with the before and after grants. */

const PERMISSION_LABEL: Record<string, string> = {
  STORES: "المتاجر والاشتراكات",
  USERS: "الحسابات",
  ORDERS: "الطلبات",
  PAYMENTS: "المدفوعات والإيصالات",
  COMPLAINTS: "Complaints",
  REPORTS: "التقارير",
};

async function manageAdmin(formData: FormData) {
  "use server";
  const owner = await requireOwner();

  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && !sameOrigin(origin, host)) return;
  if (!rateLimit(mutationBudgetKey(owner.id, "ADMIN_ROLES"), { limit: 30, windowMs: 10 * 60 * 1000 }).allowed) {
    redirect(`/admin/administrators?error=${encodeURIComponent("محاولات كثيرة في وقت قصير، انتظر قليلاً.")}`);
  }

  const action = String(formData.get("action") || "");
  // redirect() is typed never, so control flow narrows after each of these.
  const failUrl = (message: string) => `/admin/administrators?error=${encodeURIComponent(message)}`;

  if (action === "grant") {
    const email = String(formData.get("email") || "").trim().toLowerCase();
    if (!email) redirect(failUrl("اكتب بريد الحساب أولاً."));
    const target = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
    if (!target) redirect(failUrl("لا يوجد حساب على المنصة بهذا البريد. أنشئ الحساب أولاً ثم امنحه الإدارة."));

    const guard = await guardUserMutation({ targetId: target.id });
    if (!guard.ok) redirect(failUrl(guard.message));

    const permissions = normalisePermissions(formData.getAll("permissions").map(String));
    if (permissions.length === 0) redirect(failUrl("اختر قسماً واحداً على الأقل."));

    await prisma.user.update({ where: { id: target.id }, data: { role: "SUPER_ADMIN", adminPermissions: permissions } });
    await recordAudit({
      actorId: owner.id,
      action: "ADMIN_GRANTED",
      targetType: "USER",
      targetId: target.id,
      details: { email, permissions },
    });
    revalidatePath("/admin/administrators");
    redirect(`/admin/administrators?ok=${encodeURIComponent("تمت إضافة المشرف.")}`);
  }

  const userId = String(formData.get("userId") || "");
  if (!userId) redirect(failUrl("لم يُحدَّد الحساب."));

  const guard = await guardUserMutation({ targetId: userId });
  if (!guard.ok) redirect(failUrl(guard.message));

  const before = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, adminPermissions: true, email: true } });
  if (!before) redirect(failUrl("الحساب غير موجود."));

  if (action === "permissions") {
    const permissions = normalisePermissions(formData.getAll("permissions").map(String));
    await prisma.user.update({ where: { id: userId }, data: { adminPermissions: permissions } });
    await recordAudit({
      actorId: owner.id,
      action: "ADMIN_PERMISSIONS_CHANGED",
      targetType: "USER",
      targetId: userId,
      details: { before: before.adminPermissions, after: permissions },
    });
    revalidatePath("/admin/administrators");
    redirect(`/admin/administrators?ok=${encodeURIComponent("تم تحديث الصلاحيات.")}`);
  }

  if (action === "revoke") {
    await prisma.user.update({ where: { id: userId }, data: { role: "CUSTOMER", adminPermissions: [] } });
    await recordAudit({
      actorId: owner.id,
      action: "ADMIN_REVOKED",
      targetType: "USER",
      targetId: userId,
      details: { before: { role: before.role, permissions: before.adminPermissions } },
    });
    revalidatePath("/admin/administrators");
    redirect(`/admin/administrators?ok=${encodeURIComponent("تم سحب الإدارة من الحساب.")}`);
  }

  redirect(failUrl("طلب غير معروف."));
}

export default async function AdminAdministrators({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const owner = await requireOwner();
  const params = await searchParams;

  const [admins, settings] = await Promise.all([
    prisma.user.findMany({
      where: { role: "SUPER_ADMIN" },
      orderBy: { createdAt: "asc" },
      select: { id: true, email: true, displayName: true, status: true, adminPermissions: true, createdAt: true },
    }),
    prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } }),
  ]);

  const ownerEmails = resolveOwnerEmails(settings?.ownerEmail);

  return (
    <Shell nav={adminNav} user={{ name: owner.displayName || "المالك", role: "مالك المنصة" }} searchPlaceholder="ابحث في الإدارة">
      <PageTitle
        title="الإدارة والصلاحيات"
        subtitle="من يدخل لوحة الإدارة، وأي قسم يفتحه. حساب المالك محمي بالبريد لا بالدور."
      />

      {params.error ? <Alert tone="error">{params.error}</Alert> : null}
      {params.ok ? <Alert tone="ok">{params.ok}</Alert> : null}

      <Card>
        <CardHead title={`المشرفون (${admins.length})`} />
        {admins.length === 0 ? (
          <EmptyState icon="users" title="لا مشرفين" body="أضف مشرفاً ببريده وحدد الأقسام التي يفتحها." />
        ) : (
          <div style={{ display: "grid", gap: "var(--s-3)", padding: "var(--s-3)" }}>
            {admins.map((admin) => {
              const isOwner = isOwnerRecord({ email: admin.email }, ownerEmails);
              return (
                <div key={admin.id} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
                  <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                    <strong>{admin.displayName}</strong>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>{admin.email}</span>
                    {isOwner ? <Chip tone="info">مالك المنصة</Chip> : <Chip tone="neutral">مشرف</Chip>}
                    <Chip tone={admin.status === "ACTIVE" ? "ok" : "danger"}>{admin.status === "ACTIVE" ? "نشط" : "موقوف"}</Chip>
                    <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)", marginInlineStart: "auto" }}>
                      {formatDateTime(admin.createdAt)}
                    </span>
                  </div>

                  {isOwner ? (
                    <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                      المالك يفتح كل الأقسام، ولا يمكن تغيير دوره أو صلاحياته أو حالته أو بريده أو حذفه من أي شاشة.
                    </p>
                  ) : (
                    <div style={{ display: "grid", gap: "var(--s-2)" }}>
                      <form action={manageAdmin} style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap", alignItems: "center" }}>
                        <input type="hidden" name="action" value="permissions" />
                        <input type="hidden" name="userId" value={admin.id} />
                        {ADMIN_PERMISSIONS.map((permission) => (
                          <label key={permission} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: "var(--text-sm)" }}>
                            <input
                              type="checkbox"
                              name="permissions"
                              value={permission}
                              defaultChecked={admin.adminPermissions.includes(permission)}
                            />
                            {PERMISSION_LABEL[permission]}
                          </label>
                        ))}
                        <Button type="submit" variant="secondary">حفظ الصلاحيات</Button>
                      </form>
                      <form action={manageAdmin}>
                        <input type="hidden" name="action" value="revoke" />
                        <input type="hidden" name="userId" value={admin.id} />
                        <Button type="submit" variant="secondary">سحب الإدارة</Button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <CardHead title="إضافة مشرف" />
        <form action={manageAdmin} style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
          <input type="hidden" name="action" value="grant" />
          <input
            name="email"
            type="email"
            placeholder="بريد الحساب الموجود على المنصة"
            aria-label="بريد الحساب"
            style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid var(--border)" }}
          />
          <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap" }}>
            {ADMIN_PERMISSIONS.map((permission) => (
              <label key={permission} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: "var(--text-sm)" }}>
                <input type="checkbox" name="permissions" value={permission} />
                {PERMISSION_LABEL[permission]}
              </label>
            ))}
          </div>
          <Button type="submit">إضافة المشرف</Button>
          <p style={{ margin: 0, color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
            الحساب يجب أن يكون موجوداً على المنصة أولاً. الإعدادات والأمان وحذف البيانات تبقى للمالك وحده.
          </p>
        </form>
      </Card>
    </Shell>
  );
}
