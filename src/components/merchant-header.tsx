import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The merchant area's own header.
 *
 * Ahmed's instruction: the place where a seller buys a shop and the shop itself,
 * where customers buy his goods, are two different places. This header names the
 * first one and always carries the way back to the second, so no screen in the
 * merchant area can be mistaken for the marketplace.
 */
export function MerchantHeader({ children }: { children?: ReactNode }) {
  return (
    <div className="merchant-bar">
      <Link href="/open-store" className="merchant-brand" aria-label="Togarya for merchants">
        <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={26} height={26} />
        <span>Togarya for merchants</span>
      </Link>
      {children}
      <Link href="/" className="merchant-back">
        <span aria-hidden="true">←</span> Store
      </Link>
    </div>
  );
}
