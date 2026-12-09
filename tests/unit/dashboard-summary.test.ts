import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { buildMonthlySummary } from "@/modules/dashboard/domain/summary";

describe("monthly dashboard summary", () => {
  it("aggregates Decimal amounts into the correct civil-week buckets", () => {
    const summary = buildMonthlySummary([
      { occurredOn: new Date("2026-12-01T00:00:00Z"), type: "INCOME", _sum: { amount: new Prisma.Decimal("100.10") } },
      { occurredOn: new Date("2026-12-07T00:00:00Z"), type: "EXPENSE", _sum: { amount: new Prisma.Decimal("20.00") } },
      { occurredOn: new Date("2026-12-08T00:00:00Z"), type: "INCOME", _sum: { amount: new Prisma.Decimal("0.20") } },
      { occurredOn: new Date("2026-12-31T00:00:00Z"), type: "EXPENSE", _sum: { amount: new Prisma.Decimal("5.00") } }
    ], "2026-12");

    expect(summary.income).toBe("100.30");
    expect(summary.expense).toBe("25.00");
    expect(summary.balance).toBe("75.30");
    expect(summary.isNonNegative).toBe(true);
    expect(summary.weeks.map((week) => week.label)).toEqual(["1-7", "8-14", "15-21", "22-28", "29-31"]);
    expect(summary.weeks[0]?.expense).toBe("20.00");
    expect(summary.weeks[0]?.incomePercent).toBe(100);
    expect(summary.weeks[1]?.income).toBe("0.20");
  });

  it("keeps large totals exact and creates five buckets for a 31-day month", () => {
    const summary = buildMonthlySummary([
      { occurredOn: new Date("2026-01-01T00:00:00Z"), type: "INCOME", _sum: { amount: new Prisma.Decimal("999999999999.99") } },
      { occurredOn: new Date("2026-01-01T00:00:00Z"), type: "INCOME", _sum: { amount: new Prisma.Decimal("0.01") } }
    ], "2026-01");
    expect(summary.income).toBe("1000000000000.00");
    expect(summary.balance).toBe("1000000000000.00");
    expect(summary.weeks[0]?.incomePercent).toBe(100);
    expect(summary.weeks).toHaveLength(5);
  });
});
