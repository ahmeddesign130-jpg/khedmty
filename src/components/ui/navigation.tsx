import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icon";

/** Page links that keep the current query string, so filters survive paging. */
export function Pagination({
  page,
  pageCount,
  basePath,
  params,
}: {
  page: number;
  pageCount: number;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  if (pageCount <= 1) return null;
  const href = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params || {})) if (value) query.set(key, value);
    if (target > 1) query.set("page", String(target));
    const qs = query.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const pages = [page - 1, page, page + 1].filter((value) => value >= 1 && value <= pageCount);
  return (
    <nav className="gx-pager" aria-label="التنقل بين الصفحات">
      {page > 1 ? (
        <Link className="gx-pager-btn" href={href(page - 1)} aria-label="السابق">
          <Icon name="arrowLeft" size={16} style={{ transform: "scaleX(-1)" }} />
        </Link>
      ) : null}
      {pages.map((value) => (
        <Link
          key={value}
          href={href(value)}
          className="gx-pager-btn"
          aria-current={value === page ? "page" : undefined}
        >
          {value}
        </Link>
      ))}
      {page < pageCount ? (
        <Link className="gx-pager-btn" href={href(page + 1)} aria-label="التالي">
          <Icon name="arrowLeft" size={16} />
        </Link>
      ) : null}
      <span className="gx-pager-count">
        صفحة {page} من {pageCount}
      </span>
    </nav>
  );
}

/** A GET form: search plus any number of select filters, no client state. */
export function FilterBar({
  action,
  query,
  placeholder = "Search",
  selects = [],
  hidden = {},
}: {
  action: string;
  query?: string;
  placeholder?: string;
  selects?: { name: string; label: string; value?: string; options: { value: string; label: string }[] }[];
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form className="gx-filters" action={action} method="GET">
      {Object.entries(hidden).map(([key, value]) =>
        value ? <input key={key} type="hidden" name={key} value={value} /> : null,
      )}
      <label className="gx-search">
        <Icon name="search" size={17} />
        <input type="search" name="q" defaultValue={query || ""} placeholder={placeholder} aria-label={placeholder} />
      </label>
      {selects.map((select) => (
        <label key={select.name} className="gx-select">
          <span className="gx-select-label">{select.label}</span>
          <select name={select.name} defaultValue={select.value || ""}>
            {select.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      ))}
      <button type="submit" className="gx-btn gx-btn-secondary">
        تطبيق
      </button>
    </form>
  );
}

/** Tabs that are links: the URL is the state, so the back button works. */
export function Tabs({
  items,
  active,
}: {
  items: { href: string; label: string; count?: number }[];
  active: string;
}) {
  return (
    <nav className="gx-tabs" aria-label="أقسام الصفحة">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className="gx-tab" aria-current={item.href === active ? "page" : undefined}>
          {item.label}
          {typeof item.count === "number" ? <span className="gx-tab-count">{item.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

export function Section({ children }: { children: ReactNode }) {
  return <div className="gx-section">{children}</div>;
}
