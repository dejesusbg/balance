import "fake-indexeddb/auto";
import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { accountBalances, previewPersonBalance } from "@/domain/ledger";
import { validateMovement } from "@/domain/validate";
import { BalanceDB, SCHEMA_VERSION } from "./schema";
import { generateSampleMovements } from "./sample";

describe("database", () => {
  it("seeds accounts, people and settings on first run", async () => {
    const db = new BalanceDB("test-seed");
    await db.open();
    expect((await db.accounts.orderBy("order").toArray()).map((a) => a.name)).toEqual([
      "Nu",
      "Nequi",
      "Efectivo",
    ]);
    expect(await db.people.count()).toBe(3);
    expect(db.tables.map((tb) => tb.name)).not.toContain("reasons");
    expect((await db.settings.get("settings"))?.currency.code).toBe("COP");
    db.close();
  });

  it("generates sample movements that are all valid and never overdraw", async () => {
    const db = new BalanceDB("test-sample");
    await db.open();
    const [accounts, people] = await Promise.all([db.accounts.toArray(), db.people.toArray()]);
    const now = new Date(2026, 9, 1).getTime();
    const ms = generateSampleMovements({ accounts, people, now });
    expect(ms.length).toBeGreaterThan(200);
    for (const m of ms) expect(validateMovement(m)).toEqual([]);
    for (const v of accountBalances(accounts, ms).values()) {
      expect(v).toBeGreaterThanOrEqual(0);
    }
    expect(ms.every((m) => m.date <= now)).toBe(true);
    // No repayment or in-kind settlement overshoots the debt at that point.
    const sorted = [...ms].sort((a, b) => a.date - b.date);
    sorted.forEach((m, i) => {
      const p = people.find((x) => x.id === m.personId);
      if (!p) return;
      expect(previewPersonBalance(p, sorted.slice(0, i), m).overshoots).toBe(false);
    });
    expect(sorted.some((m) => m.type === "repayment")).toBe(true);
    expect(sorted.some((m) => m.essential)).toBe(true);
    expect(sorted.some((m) => m.purpose === "tithing")).toBe(true);
    db.close();
  });

  /** A database as an older version of the app left it. */
  async function oldDatabase(name: string, version: number, rows: Record<string, object[]>) {
    const old = new Dexie(name);
    old.version(version).stores({
      accounts: "id, order",
      people: "id, order",
      reasons: "id, group, order",
      movements: "id, date, type, accountId, toAccountId, personId, reasonId",
      settings: "key",
    });
    await old.open();
    for (const [table, list] of Object.entries(rows)) await old.table(table).bulkAdd(list);
    old.close();
  }

  it("upgrades a v1 database through every step", async () => {
    await oldDatabase("test-migrate-v1", 1, {
      reasons: [
        { id: "work", group: "income", name: "Tarea/Trabajo", countsForTithing: true },
        { id: "gift", group: "income", name: "Regalo", countsForTithing: false },
      ],
      movements: [
        { id: "a", type: "income", reasonId: "work", amount: 100, date: 1, note: "" },
        { id: "b", type: "income", reasonId: "gift", amount: 100, date: 2, note: "" },
      ],
      settings: [{ key: "settings", tithingRate: 0.1, lastUsed: {} }],
    });
    const db = new BalanceDB("test-migrate-v1");
    await db.open();
    expect(db.verno).toBe(SCHEMA_VERSION);
    expect(await db.movements.toArray()).toEqual([
      { id: "a", type: "income", amount: 100, date: 1, note: "Trabajo", tithe: true },
      { id: "b", type: "income", amount: 100, date: 2, note: "Regalo" },
    ]);
    expect(await db.settings.toArray()).toEqual([{ key: "settings", lastUsed: {} }]);
    db.close();
  });

  it("migrates v3 → v4: movements keep what their reasons said and meant", async () => {
    await oldDatabase("test-migrate-v4", 3, {
      accounts: [{ id: "nu", name: "Nu", openingBalance: 5, order: 0 }],
      people: [{ id: "mom", name: "Mamá", openingBalance: 0, order: 0 }],
      reasons: [
        { id: "food", group: "expense", name: "Comida", essential: true },
        { id: "fun", group: "expense", name: "Compra deseada", essential: false },
        { id: "tithe", group: "expense", name: "Diezmo", essential: false, role: "tithing" },
        { id: "fee", group: "expense", name: "Comisión bancaria", essential: false, role: "fee" },
        { id: "other", group: "expense", name: "Otro", essential: false },
        { id: "lunch", group: "loan", name: "Comida", essential: false },
      ],
      movements: [
        { id: "1", type: "expense", reasonId: "food", note: "" },
        { id: "2", type: "expense", reasonId: "food", note: "Café" },
        { id: "3", type: "expense", reasonId: "food", note: "comida china" },
        { id: "4", type: "expense", reasonId: "fun", note: "" },
        { id: "5", type: "expense", reasonId: "tithe", note: "" },
        { id: "6", type: "expense", reasonId: "fee", note: "", linkedId: "8" },
        { id: "7", type: "expense", reasonId: "other", note: "" },
        { id: "8", type: "transfer", note: "Ahorro", linkedId: "6" },
        { id: "9", type: "lend", reasonId: "lunch", personId: "mom", note: "" },
      ],
      settings: [{ key: "settings", lastExportAt: 7, lastUsed: { type: "expense", accountId: "nu", reasonByType: { expense: "food" } } }],
    });
    const db = new BalanceDB("test-migrate-v4");
    await db.open();
    expect(db.verno).toBe(SCHEMA_VERSION);
    expect(await db.movements.toArray()).toEqual([
      { id: "1", type: "expense", note: "Comida", essential: true },
      { id: "2", type: "expense", note: "Comida: Café", essential: true },
      { id: "3", type: "expense", note: "comida china", essential: true },
      { id: "4", type: "expense", note: "Compra deseada" },
      { id: "5", type: "expense", note: "", purpose: "tithing" },
      { id: "6", type: "expense", note: "", purpose: "fee", linkedId: "8" },
      { id: "7", type: "expense", note: "" },
      { id: "8", type: "transfer", note: "Ahorro", linkedId: "6" },
      { id: "9", type: "lend", personId: "mom", note: "Comida" },
    ]);
    expect(await db.accounts.count()).toBe(1);
    expect(await db.people.count()).toBe(1);
    expect(await db.settings.toArray()).toEqual([
      { key: "settings", lastExportAt: 7, lastUsed: { type: "expense", accountId: "nu" } },
    ]);
    expect([...db.backendDB().objectStoreNames]).not.toContain("reasons");
    db.close();
  });
});
