import Link from "next/link";
import { Icon } from "@/components/ui/icon";

/**
 * The header and footer a customer sees on a public page.
 *
 * The store page and the catalogue pages share one header so the search box and
 * the account link stay in the same place from page to page. The search target
 * and its label are the only things a page changes.
 */
export function PublicHeader({
  searchAction = "/search",
  searchPlaceholder = "Search stores",
  searchLabel = "Search stores",
}: {
  searchAction?: string;
  searchPlaceholder?: string;
  searchLabel?: string;
}) {
  return (
    <header className="gx-public-head">
      <div className="gx-public-bar">
        <Link href="/" className="gx-brand" aria-label="Togarya">
          <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
          <span>Togarya</span>
        </Link>
        <form className="gx-public-search" action={searchAction} method="GET">
          <label className="gx-search">
            <Icon name="search" size={18} />
            <input type="search" name="q" placeholder={searchPlaceholder} aria-label={searchLabel} />
          </label>
          <button type="submit" className="gx-btn gx-btn-primary gx-search-go" aria-label="Search">
            <Icon name="search" size={18} />
          </button>
        </form>
        <nav className="gx-public-links" aria-label="Your account">
          <Link href="/cart" className="gx-public-link">
            <Icon name="cart" size={18} />
            <span>Cart</span>
          </Link>
          <Link href="/account" className="gx-public-link">
            <Icon name="users" size={18} />
            <span>My account</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="gx-public-foot">
      <span>Togarya · The Egyptian store marketplace</span>
      <Link href="/terms">Terms and conditions</Link>
    </footer>
  );
}
