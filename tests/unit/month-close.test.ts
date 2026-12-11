import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { carryoverForBalance, isCloseableMonth, nextCivilMonth } from "@/modules/dashboard/domain/month-close";

describe("monthly close carryover", () => {
  it("carries a positive balance as system income without losing decimal precision", () => {
    expect(carryoverForBalance(new Prisma.Decimal("1250.37"))).toEqual({ type: "INCOME", amount: "1250.37" });
  });

  it("carries a negative balance as a system expense", () => {
    expect(carryoverForBalance(new Prisma.Decimal("-1250.37"))).toEqual({ type: "EXPENSE", amount: "1250.37" });
  });

  it("creates no financial entry for a zero closing balance", () => {
    expect(carryoverForBalance(new Prisma.Decimal("0.00"))).toBeNull();
  });

  it("only allows closing a valid month before the current civil month", () => {
    expect(isCloseableMonth("2026-10", "2026-12")).toBe(true);
    expect(isCloseableMonth("2026-12", "2026-12")).toBe(false);
    expect(isCloseableMonth("2027-01", "2026-12")).toBe(false);
    expect(isCloseableMonth("2026-13", "2026-12")).toBe(false);
  });

  it("advances December into January of the next year", () => {
    expect(nextCivilMonth("2026-12")).toBe("2027-01");
  });
});
