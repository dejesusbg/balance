"use client";

import { Delete } from "lucide-react";
import { t } from "@/i18n";
import styles from "./Keypad.module.css";

const MAX_DIGITS = 13;

/** Appends digits to an amount ("000" too); ignores what wouldn't fit. */
export function appendDigits(value: number, digits: string): number {
  const next = value === 0 ? digits.replace(/^0+/, "") : `${value}${digits}`;
  if (next.length > MAX_DIGITS) return value;
  return next ? Number(next) : 0;
}

export const removeDigit = (value: number) => Math.floor(value / 10);

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0"];

/**
 * Flat phone-style keypad. Long press on ⌫ clears everything. Updates are
 * applied to the latest value, so fast taps never drop digits.
 */
export function Keypad({ onChange }: { onChange: (update: (prev: number) => number) => void }) {
  return (
    <div className={styles.keypad}>
      {KEYS.map((k) => (
        <button key={k} type="button" className={styles.key} onClick={() => onChange((v) => appendDigits(v, k))}>
          {k}
        </button>
      ))}
      <button
        type="button"
        className={styles.key}
        onClick={() => onChange(removeDigit)}
        onContextMenu={(e) => {
          e.preventDefault();
          onChange(() => 0);
        }}
        aria-label={t.quickAdd.backspace}
      >
        <Delete size={26} aria-hidden />
      </button>
    </div>
  );
}
