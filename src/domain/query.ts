// Pure helpers for listing and filtering movements.

import { entryOf, type EntryOption, type Side } from "./entry";
import { movementEffect } from "./ledger";
import { isTithe } from "./tithing";
import type { ID, Movement } from "./types";

/** What an expense counts as: important, not important, or a tithe. */
export type SpendBucket = "essential" | "discretionary" | "tithing";
export const SPEND_BUCKETS: SpendBucket[] = ["essential", "discretionary", "tithing"];

export const spendBucket = (m: Movement): SpendBucket =>
  isTithe(m) ? "tithing" : m.essential ? "essential" : "discretionary";

export interface MovementFilter {
  /** Who benefits: ＋ Recibo / − Doy / ⇄ Muevo. */
  side?: Side;
  /** Specific quick-add options (e.g. only "Me pagaron"). */
  options?: EntryOption[];
  accountId?: ID;
  personId?: ID;
  /** Expenses of one kind. */
  spend?: SpendBucket;
  /** Inclusive, epoch ms. */
  from?: number;
  /** Inclusive, epoch ms. */
  to?: number;
  /** Case- and accent-insensitive search. */
  text?: string;
}

export const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/** `textOf` is what a text search looks at: by default, only the motivo. */
export function filterMovements(
  movements: Movement[],
  f: MovementFilter,
  textOf: (m: Movement) => string = (m) => m.note,
): Movement[] {
  const text = f.text ? normalize(f.text) : "";
  return movements.filter((m) => {
    if (f.side || f.options?.length) {
      const e = entryOf(m);
      if (f.side && e.side !== f.side) return false;
      if (f.options?.length && !f.options.includes(e.option)) return false;
    }
    if (f.accountId && m.accountId !== f.accountId && m.toAccountId !== f.accountId)
      return false;
    if (f.personId && m.personId !== f.personId) return false;
    if (f.spend && (m.type !== "expense" || spendBucket(m) !== f.spend)) return false;
    if (f.from !== undefined && m.date < f.from) return false;
    if (f.to !== undefined && m.date > f.to) return false;
    if (text && !normalize(textOf(m)).includes(text)) return false;
    return true;
  });
}

/** Net change across all my accounts (transfers cancel out). */
export function accountNet(m: Movement): number {
  return Object.values(movementEffect(m).accounts).reduce((a, b) => a + b, 0);
}

/** How a movement reads in a list: inflow, outflow or neutral. */
export function flowOf(m: Movement): "in" | "out" | "neutral" {
  const net = accountNet(m);
  if (net > 0) return "in";
  if (net < 0) return "out";
  return "neutral";
}
