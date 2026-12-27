import { describe, expect, it } from "vitest";
import {
  filterMovements,
  flowOf,
  type MovementFilter,
} from "./query";
import type { Movement, MovementType } from "./types";

let seq = 0;
const mv = (type: MovementType, extra: Partial<Movement> = {}): Movement => ({
  id: `m${++seq}`,
  type,
  amount: 1000,
  date: new Date(2026, 8, 10, 12).getTime(),
  note: "",
  createdAt: seq,
  updatedAt: seq,
  accountId: "nu",
  ...extra,
});

describe("filterMovements", () => {
  const list = [
    mv("expense", { essential: true, note: "Almuerzo con Café" }),
    mv("income", { accountId: "nequi" }),
    mv("transfer", { accountId: "nu", toAccountId: "cash" }),
    mv("lend", { personId: "mom" }),
  ];

  it("keeps everything without filters", () => {
    expect(filterMovements(list, {})).toHaveLength(4);
  });

  it("filters by type, account (either side of a transfer), and person", () => {
    expect(filterMovements(list, { options: ["income", "lend"] })).toHaveLength(2);
    expect(filterMovements(list, { accountId: "cash" }).map((m) => m.type)).toEqual([
      "transfer",
    ]);
    expect(filterMovements(list, { personId: "mom" })).toHaveLength(1);
  });

  it("filters by kind of expense, leaving out what isn't one", () => {
    const spent = [
      ...list,
      mv("expense"),
      mv("expense", { purpose: "fee" }),
      mv("expense", { purpose: "tithing", essential: true }),
    ];
    const count = (spend: MovementFilter["spend"]) => filterMovements(spent, { spend }).length;
    expect([count("essential"), count("discretionary"), count("tithing")]).toEqual([1, 2, 1]);
  });

  it("filters by who benefits, splitting repayments by direction", () => {
    const pays = [
      mv("repayment", { personId: "mom", direction: "in" }),
      mv("repayment", { personId: "mom", direction: "out" }),
      mv("settlement", { accountId: undefined, personId: "mom", direction: "out", forgiven: true }),
    ];
    const ids = (f: Parameters<typeof filterMovements>[1]) => filterMovements(pays, f).map((m) => m.id);
    expect(ids({ side: "in" })).toEqual([pays[0].id, pays[2].id]);
    expect(ids({ side: "out" })).toEqual([pays[1].id]);
    expect(ids({ options: ["forgivenMe"] })).toEqual([pays[2].id]);
    expect(filterMovements(list, { side: "move" }).map((m) => m.type)).toEqual(["transfer"]);
  });

  it("searches the motivo, or any text it is given, ignoring case and accents", () => {
    expect(filterMovements(list, { text: "cafe" })).toHaveLength(1);
    expect(filterMovements(list, { text: "ALMUERZO" })).toHaveLength(1);
    expect(filterMovements(list, { text: "prestaste" }, (m) => (m.type === "lend" ? "Le prestaste" : ""))).toHaveLength(1);
  });

  it("filters by inclusive date range", () => {
    const d = list[0].date;
    expect(filterMovements(list, { from: d, to: d })).toHaveLength(4);
    expect(filterMovements(list, { from: d + 1 })).toHaveLength(0);
  });
});

describe("flowOf", () => {
  it("classifies movements by their effect on my accounts", () => {
    expect(flowOf(mv("income"))).toBe("in");
    expect(flowOf(mv("expense"))).toBe("out");
    expect(flowOf(mv("transfer", { toAccountId: "cash" }))).toBe("neutral");
    expect(flowOf(mv("settlement", { accountId: undefined, personId: "mom", direction: "in" }))).toBe(
      "neutral",
    );
    expect(flowOf(mv("repayment", { personId: "mom", direction: "in" }))).toBe("in");
  });
});
