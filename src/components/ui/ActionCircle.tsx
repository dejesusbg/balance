import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from ".";
import styles from "./ActionCircle.module.css";

/** 72px circle with an icon and a label below. Opens a page or runs an action. */
export function ActionCircle({
  icon: Icon,
  label,
  tone = "neutral",
  badge,
  href,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  tone?: "neutral" | "brand";
  /** Short purple label over the bottom of the circle. */
  badge?: string;
  href?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className={`${styles.circle} ${tone === "brand" ? styles.brand : ""}`}>
        <Icon size={24} aria-hidden />
        {badge && (
          <span className={styles.badge}>
            <Badge>{badge}</Badge>
          </span>
        )}
      </span>
      <span className={styles.label}>{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={styles.action}>
      {content}
    </Link>
  ) : (
    <button type="button" className={styles.action} onClick={onClick}>
      {content}
    </button>
  );
}

/** Horizontally scrolling row that bleeds off the right edge. */
export function ActionRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}
