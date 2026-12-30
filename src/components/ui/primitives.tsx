import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";

/* The primitives every screen is built from. They are server components on
   purpose: a card, a stat or a table has no state, so it costs no JavaScript on
   a cheap phone. */

export function Card({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return <Tag className={`gx-card ${className}`.trim()}>{children}</Tag>;
}

export function CardHead({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="gx-card-head">
      <h2>{title}</h2>
      {action}
    </div>
  );
}

export function CardLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="gx-link">
      {children}
    </Link>
  );
}

/** A tiny line chart from a series of numbers, drawn as SVG so it costs nothing. */
export function Sparkline({ points, height = 34 }: { points: number[]; height?: number }) {
  const series = points.length > 1 ? points : [0, 0];
  const max = Math.max(...series);
  const min = Math.min(...series);
  const span = max - min || 1;
  const width = 100;
  const step = width / (series.length - 1);
  const coords = series.map((value, index) => [index * step, height - 4 - ((value - min) / span) * (height - 10)] as const);
  const line = coords.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width} ${height} L0 ${height} Z`;
  return (
    <svg className="gx-spark" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={area} fill="var(--accent)" opacity="0.10" />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export type Delta = { value: string; direction: "up" | "down" | "flat"; label?: string };

export function StatCard({
  label,
  value,
  unit,
  delta,
  note,
  points,
  icon,
}: {
  label: string;
  value: string;
  unit?: string;
  delta?: Delta;
  note?: string;
  points?: number[];
  icon?: IconName;
}) {
  return (
    <div className="gx-card gx-stat">
      <div className="gx-stat-k">
        {icon ? <Icon name={icon} size={15} style={{ verticalAlign: "-2px", marginInlineEnd: 4 }} /> : null}
        {label}
      </div>
      <div className="gx-stat-v">
        {value}
        {unit ? <small> {unit}</small> : null}
      </div>
      {points && points.length > 1 ? <Sparkline points={points} /> : null}
      {delta || note ? (
        <div className="gx-stat-foot">
          {delta ? (
            <span className={`gx-delta gx-delta-${delta.direction}`}>
              {delta.direction === "up" ? "▲" : delta.direction === "down" ? "▼" : "•"} {delta.value}
            </span>
          ) : null}
          {delta?.label || note ? <span style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>{delta?.label || note}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

export type ChipTone = "ok" | "warn" | "danger" | "info" | "neutral";

export function Chip({ tone = "neutral", children }: { tone?: ChipTone; children: ReactNode }) {
  return <span className={`gx-chip gx-chip-${tone}`}>{children}</span>;
}

export function EmptyState({
  icon = "spark",
  title,
  body,
  action,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="gx-empty">
      <span className="gx-empty-icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{title}</h3>
      {body ? <p>{body}</p> : null}
      {action}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "ok" | "warn"; children: ReactNode }) {
  return <div className={`gx-alert gx-alert-${tone}`}>{children}</div>;
}

export function Skeleton({ height = 16, width = "100%" }: { height?: number; width?: string }) {
  return <span className="gx-skel" style={{ display: "block", height, width }} />;
}

export function Button({
  children,
  href,
  variant = "primary",
  type = "button",
  disabled,
  className = "",
}: {
  children: ReactNode;
  href?: string;
  variant?: "primary" | "secondary";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  const cls = `gx-btn gx-btn-${variant} ${className}`.trim();
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} disabled={disabled}>
      {children}
    </button>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="gx-page-title">
      <div>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
