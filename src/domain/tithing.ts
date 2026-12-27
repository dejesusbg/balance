// Tithing: 10% of every income marked "Añadir al diezmo", minus the tithes
// recorded (expenses marked "Es diezmo"). Each income's share
// is rounded on its own, so suggestions add up exactly.

import { sortChronologically } from "./ledger";
import type { Amount, Movement } from "./types";

export const TITHE_RATE = 0.1;

/** Tithe due for one income (whole pesos). */
export const titheOf = (amount: Amount): Amount => Math.round(amount * TITHE_RATE);

/** An expense marked "Es diezmo". */
export const isTithe = (m: Movement) => m.type === "expense" && m.purpose === "tithing";

/** How a movement changes the pending tithe: + for marked income, − for tithes given. */
export function tithingDelta(m: Movement): Amount {
  if (m.type === "income" && m.tithe) return titheOf(m.amount);
  if (isTithe(m)) return -m.amount;
  return 0;
}

export interface TithingSummary {
  /** Positive = still to give; negative = given in advance. */
  pending: Amount;
  due: Amount;
  paid: Amount;
}

export function tithingSummary(movements: Movement[]): TithingSummary {
  let due = 0;
  let paid = 0;
  for (const m of movements) {
    const d = tithingDelta(m);
    if (d > 0) due += d;
    else paid -= d;
  }
  return { pending: due - paid, due, paid };
}

export interface TithingEntry {
  movement: Movement;
  delta: Amount;
  /** Pending after this movement. */
  pending: Amount;
}

/** Newest-first history of tithing-relevant movements with running pending. */
export function tithingHistory(movements: Movement[]): TithingEntry[] {
  const out: TithingEntry[] = [];
  let pending = 0;
  for (const m of sortChronologically(movements)) {
    const delta = tithingDelta(m);
    if (delta === 0) continue;
    pending += delta;
    out.push({ movement: m, delta, pending });
  }
  return out.reverse();
}
