"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";

/**
 * The table every console list is built from.
 *
 * A record is a row, not a card: headers you can sort, filters you can combine,
 * a page of rows at a time. On a phone the same row becomes a stack of
 * label/value lines instead of a squeezed table, so nothing is cut off and
 * nothing has to be scrolled sideways.
 */
export type AdminColumn = { key: string; label: string; numeric?: boolean; sortable?: boolean; primary?: boolean };
export type AdminRow = {
  id: string;
  href?: string;
  /** What the reader sees in each column. */
  cells: Record<string, ReactNode>;
  /** What sorting and filtering work on, when that is not the same as the cell text. */
  sort?: Record<string, string | number | null>;
  /** Everything the row should match when someone types in the filter box. */
  search?: string;
};
export type AdminFilter = { key: string; label: string; options: { value: string; label: string }[] };

export function AdminTable({
  columns,
  rows,
  filters = [],
  pageSize = 8,
  searchPlaceholder = "Filter these rows",
  empty = "Nothing here yet.",
  footNote,
}: {
  columns: AdminColumn[];
  rows: AdminRow[];
  filters?: AdminFilter[];
  pageSize?: number;
  searchPlaceholder?: string;
  empty?: string;
  footNote?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Record<string, string>>({});
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(0);

  const visible = useMemo(() => {
    let out = rows;
    for (const filter of filters) {
      const value = active[filter.key];
      if (value) out = out.filter((row) => String(row.sort?.[filter.key] ?? "") === value);
    }
    const needle = query.trim().toLowerCase();
    if (needle) {
      out = out.filter((row) => (row.search ?? Object.values(row.cells).join(" ")).toLowerCase().includes(needle));
    }
    if (sortKey) {
      out = [...out].sort((a, b) => {
        const left = a.sort?.[sortKey] ?? "";
        const right = b.sort?.[sortKey] ?? "";
        if (typeof left === "number" && typeof right === "number") return direction === "asc" ? left - right : right - left;
        const text = String(left).localeCompare(String(right), "ar");
        return direction === "asc" ? text : -text;
      });
    }
    return out;
  }, [rows, filters, active, query, sortKey, direction]);

  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const start = current * pageSize;
  const shown = visible.slice(start, start + pageSize);
  const template = columns.map((column) => (column.numeric ? "minmax(72px, 0.6fr)" : "minmax(0, 1fr)")).join(" ");

  function toggleSort(key: string) {
    if (sortKey === key) setDirection((value) => (value === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setDirection("asc");
    }
    setPage(0);
  }

  return (
    <div className="gx-tbl-wrap">
      <div className="gx-tbl-toolbar">
        <input
          className="gx-tbl-search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(0);
          }}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
        />
        {filters.map((filter) => (
          <select
            key={filter.key}
            className="gx-tbl-select"
            aria-label={filter.label}
            value={active[filter.key] ?? ""}
            onChange={(event) => {
              setActive((state) => ({ ...state, [filter.key]: event.target.value }));
              setPage(0);
            }}
          >
            <option value="">{filter.label}</option>
            {filter.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="gx-tbl-empty">{empty}</p>
      ) : (
        <div className="gx-tbl" role="table">
          <div className="gx-tbl-head" role="row" style={{ gridTemplateColumns: template }}>
            {columns.map((column) => (
              <button
                key={column.key}
                type="button"
                role="columnheader"
                className="gx-tbl-sort"
                data-sorted={sortKey === column.key ? direction : undefined}
                onClick={() => toggleSort(column.key)}
              >
                {column.label}
                <span aria-hidden="true">{sortKey === column.key ? (direction === "asc" ? " ▲" : " ▼") : ""}</span>
              </button>
            ))}
          </div>
          {shown.map((row) => (
            <div className="gx-tbl-row" role="row" key={row.id} style={{ gridTemplateColumns: template }}>
              {columns.map((column) => {
                const content = row.cells[column.key];
                return (
                  <div
                    className="gx-tbl-cell"
                    role="cell"
                    key={column.key}
                    data-label={column.label}
                    data-primary={column.primary ? "true" : undefined}
                  >
                    {row.href && column.primary ? (
                      <Link className="gx-tbl-link" href={row.href}>
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      <div className="gx-tbl-foot">
        <span>
          {visible.length === 0 ? "0" : `${start + 1}–${Math.min(start + pageSize, visible.length)}`} / {visible.length}
        </span>
        {footNote ? <span className="gx-tbl-note">{footNote}</span> : null}
        {pageCount > 1 ? (
          <span className="gx-tbl-pager">
            <button type="button" onClick={() => setPage(Math.max(0, current - 1))} disabled={current === 0}>
              ‹
            </button>
            <button type="button" onClick={() => setPage(Math.min(pageCount - 1, current + 1))} disabled={current >= pageCount - 1}>
              ›
            </button>
          </span>
        ) : null}
      </div>
    </div>
  );
}
