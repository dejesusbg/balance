"use client";

import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./ui.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "inverse" | "danger" | "link";
  size?: "lg" | "md" | "sm";
  full?: boolean;
  icon?: LucideIcon;
};

export function Button({
  variant = "primary",
  size = "lg",
  full,
  icon: Icon,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(styles.button, styles[size], styles[variant], full && styles.full, className)}
      {...rest}
    >
      {Icon && <Icon size={20} aria-hidden />}
      {children}
    </button>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  label: string;
  tone?: "plain" | "neutral" | "onBrand";
  size?: number;
  iconSize?: number;
};

export function IconButton({
  icon: Icon,
  label,
  tone = "plain",
  size = 48,
  iconSize = 24,
  className,
  style,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(styles.iconButton, tone !== "plain" && styles[tone], className)}
      style={{ width: size, height: size, ...style }}
      {...rest}
    >
      <Icon size={iconSize} aria-hidden />
    </button>
  );
}

/** Single-select chip row. Scrolls horizontally unless `wrap`. */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  wrap,
}: {
  label: string;
  options: { value: T; label: ReactNode }[];
  value: T | undefined;
  onChange: (v: T) => void;
  wrap?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx(styles.chips, wrap && styles.chipsWrap)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={styles.chip}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Single-select row of bordered cards (icon, title, one or two lines), e.g.
 * which account to use. Scrolls horizontally.
 */
export function ChoiceCards<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; title: string; sub?: string; icon: LucideIcon }[];
  value: T | undefined;
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx(styles.chips, styles.choices)}>
      {options.map(({ value: v, title, sub, icon: Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          className={styles.choice}
          onClick={() => onChange(v)}
        >
          <Icon size={24} aria-hidden />
          <span className={styles.choiceTitle}>{title}</span>
          {sub && <span className={`money ${styles.choiceSub}`}>{sub}</span>}
        </button>
      ))}
    </div>
  );
}

/** Label over a control. Pair with `inputClass` for the underlined input. */
export function Field({ label, children, htmlFor }: { label: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className={styles.field}>
      <label className={styles.fieldLabel} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}

export const inputClass = styles.input;

export function Toggle({
  checked,
  onChange,
  title,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <label className={styles.toggle}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={styles.toggleText}>
        <strong>{title}</strong>
        {hint && <span>{hint}</span>}
      </span>
    </label>
  );
}

export const fieldLabelClass = styles.fieldLabel;

export function Badge({ children }: { children: ReactNode }) {
  return <span className={styles.badge}>{children}</span>;
}
