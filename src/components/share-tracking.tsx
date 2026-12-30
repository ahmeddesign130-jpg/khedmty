"use client";

import { useState } from "react";

/**
 * Hand the tracking link to someone else.
 *
 * On a phone this opens the system share sheet (WhatsApp, Messages, whatever he
 * uses); where that is not available it copies the link and says so, so the
 * button never does nothing.
 */
export function ShareTracking({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // A cancelled share sheet is not an error worth shouting about.
    }
  }

  return (
    <button type="button" onClick={share} className="gx-btn gx-btn-secondary">
      {copied ? "Link copied" : "Share tracking"}
    </button>
  );
}
