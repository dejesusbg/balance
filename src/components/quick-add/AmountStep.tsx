"use client";

import { ArrowLeftRight, Minus, Plus, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef } from "react";
import { OPTIONS_BY_SIDE, SIDES, sideOf, type EntryOption, type Side } from "@/domain/entry";
import { t } from "@/i18n";
import { Button, ChipGroup, IconButton } from "../ui";
import { appendDigits, Keypad, removeDigit } from "../ui/Keypad";
import { Segmented } from "../ui/Segmented";
import { FlowBar } from "./FlowBar";
import { revealChosen } from "./revealChosen";
import styles from "./QuickAdd.module.css";

const SIDE_ICON = { in: Plus, out: Minus, move: ArrowLeftRight } as const;

/**
 * Step 1: what happened and how much. The amount takes digits from the
 * on-screen keypad and from a physical keyboard (Enter continues).
 */
export function AmountStep({
  title,
  option,
  onSide,
  onOption,
  amountText,
  onAmount,
  canContinue,
  onNext,
  onClose,
}: {
  title: string;
  option: EntryOption;
  onSide: (side: Side) => void;
  onOption: (option: EntryOption) => void;
  amountText: string;
  onAmount: (update: (prev: number) => number) => void;
  canContinue: boolean;
  onNext: () => void;
  onClose: () => void;
}) {
  const side = sideOf(option);
  const amountRef = useRef<HTMLOutputElement>(null);
  const optionsRef = useRef<HTMLDivElement>(null);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const target = e.target instanceof HTMLElement ? e.target : null;
    if (target?.closest("input, textarea, select, [contenteditable]")) return;

    if (/^[0-9]$/.test(e.key)) onAmount((v) => appendDigits(v, e.key));
    else if (e.key === "Backspace") onAmount(removeDigit);
    else if (e.key === "Enter") {
      // Buttons keep their own Enter, except the option already chosen.
      if (target?.closest("button, a") && !target.closest('[aria-checked="true"]')) return;
      if (canContinue) onNext();
    } else return;

    e.preventDefault();
    // Typing after picking an option: the next Enter belongs to the amount.
    if (e.key !== "Enter") amountRef.current?.focus();
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    const el = amountRef.current;
    // The attribute makes showModal() start here instead of on "close" (it
    // runs after this effect); focus() covers coming back from step 2.
    el?.setAttribute("autofocus", "");
    el?.focus();
  }, []);

  useEffect(() => revealChosen(optionsRef.current), [option]);

  return (
    <div className={styles.form}>
      <FlowBar
        title={title}
        left={<IconButton icon={X} iconSize={30} label={t.quickAdd.close} onClick={onClose} />}
      />
      <div className={styles.stepOne}>
        <Segmented
          label={t.side.label}
          options={SIDES.map((v) => ({ value: v, label: t.side[v], icon: SIDE_ICON[v] }))}
          value={side}
          onChange={onSide}
        />
        <div ref={optionsRef} className={styles.options}>
          <ChipGroup
            label={t.side[side]}
            options={OPTIONS_BY_SIDE[side].map((o) => ({ value: o, label: t.entryOption[o] }))}
            value={option}
            onChange={onOption}
          />
        </div>
        <div className={styles.amountBlock}>
          <div className={styles.label} id="qa-amount-label">
            {option === "adjustment" ? t.quickAdd.realBalance : t.quickAdd.amount}
          </div>
          <output
            ref={amountRef}
            tabIndex={-1}
            className={`${styles.amount} ${side === "in" ? "money-in" : ""}`}
            aria-live="polite"
            aria-labelledby="qa-amount-label"
          >
            {amountText}
            <i className={styles.caret} aria-hidden />
          </output>
          <p className={styles.keyboardHint}>{t.quickAdd.keyboardHint}</p>
        </div>
      </div>
      <div className={styles.keypadArea}>
        <Keypad onChange={onAmount} />
      </div>
      <div className={styles.footer}>
        <Button full disabled={!canContinue} onClick={onNext}>
          {t.quickAdd.next}
        </Button>
      </div>
    </div>
  );
}
