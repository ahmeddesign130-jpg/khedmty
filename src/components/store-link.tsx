"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";

/**
 * The store's own address, in a form the merchant can hand to a customer.
 *
 * It is the public link, shown in full, with one button that copies it. Nothing
 * here invents an address: the slug is the store's own, and the origin is the
 * one the page was opened on.
 */
export default function StoreLink({
  slug,
  tone = "card",
}: {
  slug: string;
  tone?: "card" | "inline";
}) {
  const [copied, setCopied] = useState(false);
  const path = `/store/${encodeURIComponent(slug)}`;
  const full = typeof window === "undefined" ? path : `${window.location.origin}${path}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The link is on screen either way, so a refused clipboard is not a failure.
    }
  }

  const body = (
    <>
      <span className="store-link-label">
        <Icon name="store" size={16} /> Your store link
      </span>
      <a className="store-link-url" href={path} dir="ltr">
        {full}
      </a>
      <button type="button" className="gx-btn gx-btn-secondary" onClick={copy} data-copied={copied}>
        {copied ? <><Icon name="check" size={16} /> Copied</> : "Copy the link"}
      </button>
    </>
  );

  if (tone === "inline") {
    return <div className="store-link store-link-inline">{body}</div>;
  }
  return <div className="store-link">{body}</div>;
}
