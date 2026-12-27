import { describe, expect, it } from "vitest";
import { titheOf, tithingHistory, tithingSummary } from "./tithing";
import type { Movement, MovementType } from "./types";

let seq = 0;
const mv = (type: MovementType, amount: number, extra: Partial<Movement> = {}): Movement => ({
  id: `m${++seq}`,
  type,
  amount,
  date: seq,
  note: "",
  createdAt: seq,
  updatedAt: seq,
  accountId: "nu",
  ...extra,
});
const income = (amount: number, tithe = true) => mv("income", amount, { tithe });

describe("tithing", () => {
  it("is a fixed 10%, rounded per income", () => {
    expect(titheOf(123_456)).toBe(12_346);
    expect(titheOf(1_000_000)).toBe(100_000);
  });

  it("owes 10% of marked income minus tithes recorded", () => {
    const ms = [
      income(1_000_000),
      income(200_000, false), // not marked
      income(345_000),
      mv("expense", 80_000, { purpose: "tithing" }),
      mv("expense", 50_000, { essential: true }),
      mv("expense", 2_000, { purpose: "fee" }),
      mv("transfer", 999_999, { toAccountId: "cash", tithe: true }),
    ];
    expect(tithingSummary(ms)).toEqual({ due: 134_500, paid: 80_000, pending: 54_500 });
  });

  it("can be given in advance (negative pending)", () => {
    expect(tithingSummary([mv("expense", 30_000, { purpose: "tithing" })]).pending).toBe(-30_000);
  });

  it("keeps a newest-first history with running pending", () => {
    const h = tithingHistory([income(500_000), mv("expense", 50_000, { purpose: "tithing" }), income(100_000, false)]);
    expect(h.map((e) => [e.delta, e.pending])).toEqual([
      [-50_000, 0],
      [50_000, 50_000],
    ]);
  });
});
