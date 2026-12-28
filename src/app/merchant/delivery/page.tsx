import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MerchantHeader } from "@/components/merchant-header";
import { MerchantNoStore } from "@/components/merchant-no-store";
import { Card, PageTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Delivery areas | Togarya", robots: { index: false, follow: false } };

/**
 * Where a store delivers.
 *
 * Ahmed's model is per governorate: a store publishes into the governorates it
 * chooses, and each governorate has its own courier and its own price. This
 * screen is the choosing. The price is not here yet, on purpose: until he says
 * whether the store or the courier sets it, a price field would be a guess
 * dressed as a setting.
 */
async function saveCoverage(formData: FormData) {
  "use server";
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true } });
  if (!store) redirect("/merchant/delivery");

  const chosen = formData.getAll("governorate").map((value) => String(value)).filter(Boolean);
  const known = await prisma.governorate.findMany({ where: { isActive: true }, select: { id: true } });
  const allowed = new Set(known.map((row) => row.id));
  const wanted = chosen.filter((id) => allowed.has(id));

  await prisma.$transaction([
    prisma.storeGovernorate.deleteMany({ where: { storeId: store.id, governorateId: { notIn: wanted.length ? wanted : ["__none__"] } } }),
    ...wanted.map((governorateId) =>
      prisma.storeGovernorate.upsert({
        where: { storeId_governorateId: { storeId: store.id, governorateId } },
        create: { storeId: store.id, governorateId },
        update: { isActive: true },
      }),
    ),
  ]);

  revalidatePath("/merchant/delivery");
  redirect("/merchant/delivery?saved=1");
}

export default async function MerchantDelivery({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { saved } = await searchParams;

  const store = await prisma.store.findUnique({
    where: { ownerId: user.id },
    select: { id: true, name: true, city: true, governorates: { select: { governorateId: true } } },
  });
  if (!store) return <MerchantNoStore name={user.displayName} />;

  const governorates = await prisma.governorate.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, nameAr: true, nameEn: true, code: true },
  });
  const served = new Set(store.governorates.map((row) => row.governorateId));

  return (
    <main dir="rtl" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main" style={{ maxWidth: 820, margin: "0 auto", padding: "var(--s-4) var(--s-4) 96px" }}>
        <MerchantHeader />
        <PageTitle
          title="Delivery areas"
          subtitle={`Which governorates ${store.name} delivers to. Customers outside them will not be able to order from your store.`}
        />
        {saved ? <p role="status" style={{ marginBottom: "var(--s-3)", fontWeight: 700 }}>Saved.</p> : null}

        <Card as="section">
          <form action={saveCoverage} style={{ display: "grid", gap: "var(--s-2)", padding: "var(--s-3)" }}>
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
              Choose every governorate you can actually deliver to. Nothing is selected until you choose it.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "var(--s-2)" }}>
              {governorates.map((governorate) => (
                <label
                  key={governorate.id}
                  style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", border: "1px solid var(--line-soft)", borderRadius: 12, fontSize: "var(--text-sm)", fontWeight: 600 }}
                >
                  <input type="checkbox" name="governorate" value={governorate.id} defaultChecked={served.has(governorate.id)} />
                  <span>{governorate.nameAr}</span>
                  <span style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>{governorate.nameEn}</span>
                </label>
              ))}
            </div>
            <div>
              <button type="submit" className="gx-btn gx-btn-primary">Save the delivery areas</button>
            </div>
          </form>
        </Card>
      </div>
    </main>
  );
}
