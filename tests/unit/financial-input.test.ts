import { describe, expect, it } from "vitest";
import { normalizeCategoryName, parseAmountInput, parseCivilDate } from "@/modules/transactions/domain/financial-input";

describe("financial input", () => {
  it("normalizes decimal strings without using floating point", () => {
    expect(parseAmountInput("12,3")).toBe("12.30");
    expect(parseAmountInput("0004.05")).toBe("4.05");
    expect(parseAmountInput("999999999999,99")).toBe("999999999999.99");
  });

  it("rejects invalid, zero, over-precision, and out-of-range amounts", () => {
    for (const value of ["0", "-1", "1.234", "1.000,00", "1000000000000", "abc", "1."]) {
      expect(parseAmountInput(value), value).toBeNull();
    }
  });

  it("validates civil dates including leap days without timezone conversion", () => {
    expect(parseCivilDate("2024-02-29")).toBe("2024-02-29");
    expect(parseCivilDate("2025-02-29")).toBeNull();
    expect(parseCivilDate("2026-13-01")).toBeNull();
    expect(parseCivilDate("2026-2-01")).toBeNull();
  });

  it("normalizes category names for household uniqueness", () => {
    expect(normalizeCategoryName("  Café   da manhã ")).toBe("café da manhã");
    expect(normalizeCategoryName("ALUGUEL")).toBe("aluguel");
  });
});
