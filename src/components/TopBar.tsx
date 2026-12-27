"use client";

import { ChevronLeft, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { t } from "@/i18n";
import { useQuickAdd } from "./quick-add/QuickAdd";
import type { QuickAddPreset } from "./quick-add/QuickAddForm";
import { IconButton } from "./ui";
import styles from "./TopBar.module.css";

/**
 * Sticky bar with back on the left, an optional centered title and "add
 * movement" on the right. Goes back in history, or to `fallback` when the
 * page was opened directly.
 */
export function TopBar({
  title,
  fallback = "/",
  root,
  icon = "back",
  tone = "page",
  add,
  actions,
}: {
  title?: string;
  fallback?: string;
  /** Section listed in the desktop sidebar: there it needs no way back. */
  root?: boolean;
  icon?: "back" | "close";
  /** "band" sits on a lavender header (--surface-band). */
  tone?: "page" | "band";
  /** Pre-fills the add button (e.g. this account), or `false` to hide it. */
  add?: QuickAddPreset | false;
  /** Extra icon buttons, left of add. Also shown on desktop. */
  actions?: ReactNode;
}) {
  const router = useRouter();
  const { openNew } = useQuickAdd();
  const back = () => (window.history.length > 1 ? router.back() : router.push(fallback));
  return (
    <div className={`${styles.bar} ${styles[tone]} ${root ? styles.root : ""}`}>
      <div className={styles.back}>
        {icon === "back" ? (
          <IconButton icon={ChevronLeft} iconSize={34} label={t.common.back} onClick={back} />
        ) : (
          <IconButton icon={X} iconSize={30} label={t.common.close} onClick={back} />
        )}
      </div>
      <div className={styles.title}>{title}</div>
      <div className={styles.actions}>
        {actions}
        {add !== false && (
          <span className="mobile-only">
            <IconButton icon={Plus} iconSize={28} label={t.quickAdd.open} onClick={() => openNew(add)} />
          </span>
        )}
      </div>
    </div>
  );
}
