import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/pos-time.mjs";
import { answerAsDelivery, answerAsMandeb, handAsDelivery, handAsMandeb, refuseAsDelivery, takeAsDelivery, takeAsMandeb } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "My deliveries | Togarya", robots: { index: false, follow: false } };

const stamp = (date: Date | null) => (date ? date.toISOString().slice(0, 16).replace("T", " ") : "—");

/**
 * The courier's screen: the مندوب's offers and the دليفري's, each with the two
 * buttons that move the order on. Nothing here decides anything: every button
 * asks the chain, which checks the assignment against the signed-in account.
 */
export default async function CourierPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/courier");

  const profile = await prisma.courierProfile.findUnique({ where: { userId: user.id } });
  if (!profile) {
    return (
      <main dir="ltr" className="gx-shell gx-market">
        <div className="gx-public-main" style={{ maxWidth: 720, margin: "0 auto", padding: "var(--s-5)" }}>
          <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800 }}>My deliveries</h1>
          <p style={{ marginTop: "var(--s-2)", color: "var(--ink-muted)" }}>
            This account is not registered as a مندوب or a دليفري yet. The team sets that up.
          </p>
          <Link className="gx-link" href="/account" style={{ display: "inline-block", marginTop: "var(--s-3)" }}>Back to my account</Link>
        </div>
      </main>
    );
  }

  const isMandeb = profile.kind === "MANDEB";
  const dispatches = await prisma.orderDispatch.findMany({
    where: isMandeb ? { mandebId: profile.id } : { deliveryId: profile.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      orderId: true,
      governorate: true,
      mandebOfferedAt: true,
      mandebAcceptedAt: true,
      mandebTakenAt: true,
      handedAt: true,
      deliveryOfferedAt: true,
      deliveryAcceptedAt: true,
      deliveryTakenAt: true,
      deliveredAt: true,
      refusedAt: true,
      order: { select: { orderNo: true, total: true, status: true, addressText: true } },
    },
  });

  return (
    <main dir="ltr" className="gx-shell gx-market">
      <div className="gx-public-main" style={{ maxWidth: 820, margin: "0 auto", padding: "var(--s-4)" }}>
        <h1 style={{ fontSize: "var(--text-xl)", fontWeight: 800 }}>My deliveries</h1>
        <p style={{ marginTop: "var(--s-2)", color: "var(--ink-muted)" }}>
          {isMandeb ? "مندوب" : "دليفري"} · {profile.governorate}
        </p>
        {dispatches.length === 0 ? <p style={{ marginTop: "var(--s-4)" }}>Nothing assigned to you right now.</p> : null}
        <div style={{ display: "grid", gap: "var(--s-3)", marginTop: "var(--s-4)" }}>
          {dispatches.map((row) => {
            const accepted = isMandeb ? row.mandebAcceptedAt : row.deliveryAcceptedAt;
            const taken = isMandeb ? row.mandebTakenAt : row.deliveryTakenAt;
            const done = isMandeb ? row.handedAt : row.deliveredAt ?? row.refusedAt;
            return (
              <section key={row.orderId} className="gx-card" style={{ padding: "var(--s-3)", display: "grid", gap: "var(--s-2)" }}>
                <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{row.order.orderNo}</strong>
                  <span>{formatMoney(row.order.total)}</span>
                  <span style={{ color: "var(--ink-muted)" }}>{row.order.status}</span>
                  <span style={{ marginInlineStart: "auto", color: "var(--ink-muted)", fontSize: "var(--text-sm)" }}>
                    offered {stamp(isMandeb ? row.mandebOfferedAt : row.deliveryOfferedAt)}
                  </span>
                </div>
                {row.order.addressText ? <div style={{ fontSize: "var(--text-sm)" }}>{row.order.addressText}</div> : null}
                <div style={{ display: "flex", gap: "var(--s-2)", flexWrap: "wrap" }}>
                  {!accepted ? (
                    <>
                      <form action={isMandeb ? answerAsMandeb : answerAsDelivery}>
                        <input type="hidden" name="orderId" value={row.orderId} />
                        <input type="hidden" name="answer" value="accept" />
                        <button className="gx-btn gx-btn-primary" type="submit">Accept</button>
                      </form>
                      <form action={isMandeb ? answerAsMandeb : answerAsDelivery}>
                        <input type="hidden" name="orderId" value={row.orderId} />
                        <input type="hidden" name="answer" value="reject" />
                        <button className="gx-btn" type="submit">Reject</button>
                      </form>
                    </>
                  ) : null}
                  {accepted && !taken ? (
                    <form action={isMandeb ? takeAsMandeb : takeAsDelivery}>
                      <input type="hidden" name="orderId" value={row.orderId} />
                      <button className="gx-btn gx-btn-primary" type="submit">I took the order</button>
                    </form>
                  ) : null}
                  {taken && !done ? (
                    <form action={isMandeb ? handAsMandeb : handAsDelivery}>
                      <input type="hidden" name="orderId" value={row.orderId} />
                      <button className="gx-btn gx-btn-primary" type="submit">{isMandeb ? "I handed it to the دليفري" : "I handed it to the customer"}</button>
                    </form>
                  ) : null}
                  {!isMandeb && taken && !row.refusedAt && !row.deliveredAt ? (
                    <form action={refuseAsDelivery}>
                      <input type="hidden" name="orderId" value={row.orderId} />
                      <button className="gx-btn" type="submit">The customer refused it</button>
                    </form>
                  ) : null}
                </div>
                {done ? (
                  <div style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
                    {isMandeb ? "handed to the دليفري" : row.deliveredAt ? "delivered to the customer" : "the customer refused it"} · {stamp(done)}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
