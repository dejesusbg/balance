"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { t } from "@/i18n";
import { IconButton } from ".";
import styles from "./Sheet.module.css";

/**
 * Modal built on <dialog> (focus trap, Esc to close, inert page). On phones
 * it's a bottom sheet, or the whole screen with `full`; on desktop, a
 * centered dialog. Tapping the scrim closes it.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  full,
  bare,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Whole screen on phones, fixed height on desktop (multi-step flows). */
  full?: boolean;
  /** Children manage their own scrolling, padding and header. */
  bare?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`${styles.sheet} ${full ? styles.full : ""}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className={styles.inner}>
          {!bare && (
            <header className={styles.header}>
              <h2 className="section-title">{title}</h2>
              <IconButton icon={X} iconSize={28} label={t.common.close} onClick={onClose} />
            </header>
          )}
          <div className={bare ? styles.bodyBare : styles.body}>{children}</div>
          {footer && <div className={styles.footer}>{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
