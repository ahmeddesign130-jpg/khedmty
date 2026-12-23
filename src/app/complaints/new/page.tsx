import Link from "next/link";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { PUBLIC_STORE } from "@/lib/public-store";
import { getCurrentUser } from "@/lib/auth";
import { ComplaintForm, type StoreOption } from "./complaint-form";

export default async function NewComplaintPage() {
  // Filling a form and being refused at the end is a wasted minute. A visitor is
  // told up front that a complaint needs an account, and why.
  const user = await getCurrentUser();
  // Only shops the public can see: a complaint about a test store would land on
  // an account nobody watches.
  let stores: StoreOption[] = [];
  try {
    stores = await prisma.store.findMany({
      where: PUBLIC_STORE,
      orderBy: { name: "asc" },
      take: 200,
      select: { id: true, name: true },
    });
  } catch {
    stores = [];
  }

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-mesh" aria-hidden="true" />
      <div className="gx-public-main">
        <div className="gx-card" style={{ padding: "var(--s-5)", maxWidth: 720, margin: "0 auto" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800, marginBottom: "var(--s-2)" }}>Complaint about a store</h1>
          {user ? (
            <Suspense fallback={null}>
              <ComplaintForm stores={stores} />
            </Suspense>
          ) : (
            <p style={{ color: "var(--ink-muted)", fontSize: "var(--text-sm)", lineHeight: 1.9 }}>
              A complaint needs a Togarya account, so the team can come back to you with its decision.{" "}
              <Link href="/login?next=/complaints/new" className="gx-link">Sign in here</Link>{" "}
              or{" "}
              <Link href="/register" className="gx-link">Create an account</Link>.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
