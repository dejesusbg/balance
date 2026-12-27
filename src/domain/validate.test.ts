import { describe, expect, it } from "vitest";
import { validateMovement, type MovementDraft } from "./validate";

const draft = (d: Partial<MovementDraft>): MovementDraft => ({
  type: "expense",
  amount: 1000,
  date: 0,
  note: "",
  ...d,
});

describe("validateMovement", () => {
  it("accepts a valid expense", () => {
    expect(
      validateMovement(draft({ accountId: "nu" })),
    ).toEqual([]);
  });

  it("requires a positive integer amount", () => {
    for (const amount of [0, -5, 1.5]) {
      expect(
        validateMovement(draft({ amount, accountId: "nu" })),
      ).toContain("amountRequired");
    }
  });

  it("allows negative adjustments", () => {
    expect(
      validateMovement(draft({ type: "adjustment", amount: -500, accountId: "nu" })),
    ).toEqual([]);
  });

  it("rejects transfers to the same account", () => {
    expect(
      validateMovement(
        draft({ type: "transfer", accountId: "nu", toAccountId: "nu" })),
    ).toEqual(["sameAccount"]);
  });

  it("accepts a repayment, and never asks for a motivo", () => {
    expect(
      validateMovement(
        draft({ type: "repayment", accountId: "nu", personId: "dad", direction: "in" })),
    ).toEqual([]);
  });

  it("settlement needs a person and direction but no account", () => {
    expect(
      validateMovement(
        draft({ type: "settlement", accountId: "nu" })),
    ).toEqual(["unexpectedAccount", "personRequired", "directionRequired"]);
  });
});
