import { describe, expect, it } from "vitest";
import { firstOccurrenceOnOrAfter, nextOccurrenceDate } from "@/modules/recurrences/domain/calendar";

describe("recurrence calendar", () => {
  it("advances daily, weekly, and custom intervals as civil days", () => {
    expect(nextOccurrenceDate("2026-12-31", "DAILY", null, null)).toBe("2027-01-01");
    expect(nextOccurrenceDate("2026-12-31", "WEEKLY", null, null)).toBe("2027-01-07");
    expect(nextOccurrenceDate("2026-12-31", "CUSTOM", 10, null)).toBe("2027-01-10");
  });

  it("uses the original monthly anchor and clamps to short months", () => {
    expect(nextOccurrenceDate("2025-01-31", "MONTHLY", null, 31)).toBe("2025-02-28");
    expect(nextOccurrenceDate("2025-02-28", "MONTHLY", null, 31)).toBe("2025-03-31");
    expect(nextOccurrenceDate("2024-01-31", "MONTHLY", null, 31)).toBe("2024-02-29");
  });

  it("returns null for invalid inputs instead of shifting the date", () => {
    expect(nextOccurrenceDate("2025-02-29", "DAILY", null, null)).toBeNull();
    expect(nextOccurrenceDate("2025-01-01", "CUSTOM", null, null)).toBeNull();
    expect(nextOccurrenceDate("2025-01-01", "MONTHLY", null, null)).toBeNull();
  });

  it("finds the next scheduled date on or after the edit date", () => {
    expect(firstOccurrenceOnOrAfter("2026-12-01", "2026-12-11", "DAILY", null, null)).toBe("2026-12-11");
    expect(firstOccurrenceOnOrAfter("2026-12-01", "2026-12-11", "WEEKLY", null, null)).toBe("2026-12-15");
    expect(firstOccurrenceOnOrAfter("2025-01-31", "2025-03-01", "MONTHLY", null, 31)).toBe("2025-03-31");
  });
});
