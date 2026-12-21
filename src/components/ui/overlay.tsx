"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icon";

/**
 * A dialog on the native <dialog> element: focus trapping, Escape and the
 * backdrop come from the platform, so this costs one small component and no
 * focus-management code of our own.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="gx-dialog"
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="gx-dialog-head">
        <h2>{title}</h2>
        <button type="button" className="gx-icon-btn" aria-label="إغلاق" onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className="gx-dialog-body">{children}</div>
      {footer ? <div className="gx-dialog-foot">{footer}</div> : null}
    </dialog>
  );
}

/** A menu that opens from a button, on <details> so it needs no JavaScript. */
export function Dropdown({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="gx-dropdown">
      <summary className="gx-btn gx-btn-secondary" style={{ listStyle: "none" }}>
        {label}
        <Icon name="menu" size={16} />
      </summary>
      <div className="gx-dropdown-panel">{children}</div>
    </details>
  );
}
