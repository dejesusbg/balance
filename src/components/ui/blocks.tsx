// Larger pieces shared by the screens: tiles, lists, cards and big amounts.

import { ChevronRight, Search, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Button } from ".";
import styles from "./blocks.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

type PressProps = { href?: string; onClick?: () => void };

/** Link, button or plain box, depending on what it's given. */
function Press({ href, onClick, className, children }: PressProps & { className: string; children: ReactNode }) {
  if (href)
    return (
      <Link href={href} className={cx(className, styles.press)} onClick={onClick}>
        {children}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" className={cx(className, styles.press)} onClick={onClick}>
        {children}
      </button>
    );
  return <div className={className}>{children}</div>;
}

/** 48px disc behind an icon. */
export function IconCircle({
  icon: Icon,
  tone = "neutral",
}: {
  icon: LucideIcon;
  tone?: "neutral" | "in" | "tint" | "brand";
}) {
  return (
    <span className={cx(styles.disc, styles[`disc_${tone}`])} aria-hidden>
      <Icon size={24} />
    </span>
  );
}

/** Grey rounded row, 56px tall ("Detalles de mi cuenta"). */
export function Tile({
  icon: Icon,
  title,
  sub,
  value,
  chevron,
  ...press
}: PressProps & { icon: LucideIcon; title: string; sub?: string; value?: ReactNode; chevron?: boolean }) {
  return (
    <Press {...press} className={styles.tile}>
      <Icon size={24} aria-hidden />
      <span className={styles.text}>
        <span className={styles.tileTitle}>{title}</span>
        {sub && <span className={styles.tileSub}>{sub}</span>}
      </span>
      {value && <span className={cx("money", styles.tileValue)}>{value}</span>}
      {chevron && <ChevronRight size={24} className={styles.chevron} aria-hidden />}
    </Press>
  );
}

/** Lavender tile with a bold title, a grey line and an icon disc. */
export function PromoTile({
  icon: Icon,
  title,
  text,
  action,
  ...press
}: PressProps & { icon: LucideIcon; title: string; text?: ReactNode; action?: ReactNode }) {
  return (
    <Press {...press} className={styles.promo}>
      <span className={styles.text}>
        <span className={styles.promoTitle}>{title}</span>
        {text && <span className={styles.promoText}>{text}</span>}
        {action && <span className={styles.promoAction}>{action}</span>}
      </span>
      <span className={styles.promoDisc} aria-hidden>
        <Icon size={24} />
      </span>
    </Press>
  );
}

/** White card with a 2px grey border that holds CardRow items. */
export function CardList({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul className={styles.card} aria-label={label}>
      {children}
    </ul>
  );
}

/** Row inside a CardList. `accent` is for "add…" rows: purple icon and text. */
export function CardRow({
  icon,
  title,
  sub,
  value,
  accent,
  trailing,
  ...press
}: PressProps & {
  icon: LucideIcon;
  title: string;
  sub?: ReactNode;
  value?: ReactNode;
  accent?: boolean;
  /** Extra controls outside the pressable area (e.g. reorder). */
  trailing?: ReactNode;
}) {
  return (
    <li className={styles.cardItem}>
      <Press {...press} className={cx(styles.cardRow, accent && styles.accent)}>
        <IconCircle icon={icon} />
        <span className={styles.text}>
          <span className={styles.cardTitle}>{title}</span>
          {sub && <span className={styles.cardSub}>{sub}</span>}
        </span>
        {value && <span className={cx("money", styles.cardValue)}>{value}</span>}
      </Press>
      {trailing}
    </li>
  );
}

/** Full-width menu row: bare icon, bold title, grey line, chevron. */
export function MenuRow({
  icon: Icon,
  title,
  sub,
  value,
  tone,
  ...press
}: PressProps & { icon: LucideIcon; title: string; sub?: ReactNode; value?: ReactNode; tone?: "danger" }) {
  return (
    <Press {...press} className={cx(styles.menuRow, tone && styles[tone])}>
      <Icon size={24} aria-hidden />
      <span className={styles.text}>
        <span className={styles.menuTitle}>{title}</span>
        {sub && <span className={styles.menuSub}>{sub}</span>}
      </span>
      {value && <span className={cx("money", styles.tileValue)}>{value}</span>}
      {(press.href || press.onClick) && <ChevronRight size={24} className={styles.chevron} aria-hidden />}
    </Press>
  );
}

/** Grey label over a large amount ("Saldo disponible"). */
export function BigAmount({
  label,
  children,
  size = "lg",
  tone,
}: {
  label: string;
  children: ReactNode;
  /** lg = 36px (account balance), md = 28px (band headers). */
  size?: "lg" | "md";
  tone?: "in";
}) {
  return (
    <div className={styles.big}>
      <div className={styles.bigLabel}>{label}</div>
      <div className={cx("money", styles.bigValue, size === "md" && styles.bigMd, tone && `money-${tone}`)}>
        {children}
      </div>
    </div>
  );
}

/** Grey search pill. Other props go to the input. */
export function SearchField({ label, ...input }: { label: string } & ComponentProps<"input">) {
  return (
    <label className={styles.search}>
      <Search size={24} aria-hidden />
      <input type="search" placeholder={label} aria-label={label} {...input} />
    </label>
  );
}

/** Pale purple card with a drawing, a headline and one button (empty states). */
export function PromoCard({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  /** Wrap words in <em> to color them purple. */
  title: ReactNode;
  text?: ReactNode;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <section className={styles.hero}>
      <span className={styles.heroArt} aria-hidden>
        <Icon size={64} />
      </span>
      <h2 className={styles.heroTitle}>{title}</h2>
      {text && <p className={styles.heroText}>{text}</p>}
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
    </section>
  );
}
