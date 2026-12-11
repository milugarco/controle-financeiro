import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getDashboardData, normalizeDashboardMonth } from "@/modules/dashboard/application/queries";

const suffix = randomUUID();
const userId = randomUUID();
let householdId = "";
let incomeCategoryId = "";
let expenseCategoryId = "";
let recurrenceId = "";

describe("household dashboard aggregation", () => {
  beforeAll(async () => {
    await prisma.$connect();
    await prisma.user.create({ data: { id: userId, name: "Dashboard test", email: `dashboard-${suffix}@example.invalid` } });
    const household = await prisma.household.create({ data: { name: `Dashboard ${suffix}` } });
    householdId = household.id;
    await prisma.householdMember.create({ data: { householdId, userId, role: "OWNER" } });
    const [income, expense] = await Promise.all([
      prisma.category.create({ data: { householdId, name: "Dashboard income", normalizedName: "dashboard income", type: "INCOME" } }),
      prisma.category.create({ data: { householdId, name: "Dashboard expense", normalizedName: "dashboard expense", type: "EXPENSE" } })
    ]);
    incomeCategoryId = income.id;
    expenseCategoryId = expense.id;
  });

  afterAll(async () => {
    if (householdId) {
      await prisma.transaction.deleteMany({ where: { householdId } });
      await prisma.recurrenceOccurrence.deleteMany({ where: { recurrence: { householdId } } });
      await prisma.recurrence.deleteMany({ where: { householdId } });
      await prisma.category.deleteMany({ where: { householdId } });
      await prisma.householdMember.deleteMany({ where: { householdId } });
      await prisma.household.delete({ where: { id: householdId } });
    }
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  it("counts only non-voided transactions inside the selected civil month", async () => {
    const date = (value: string) => new Date(`${value}T00:00:00.000Z`);
    await prisma.transaction.createMany({ data: [
      { householdId, description: "June income", amount: "500.25", type: "INCOME", occurredOn: date("2026-06-01"), categoryId: incomeCategoryId, createdById: userId },
      { householdId, description: "June expense", amount: "99.99", type: "EXPENSE", occurredOn: date("2026-06-30"), categoryId: expenseCategoryId, createdById: userId },
      { householdId, description: "Other month", amount: "1000.00", type: "INCOME", occurredOn: date("2026-07-01"), categoryId: incomeCategoryId, createdById: userId },
      { householdId, description: "Voided income", amount: "200.00", type: "INCOME", occurredOn: date("2026-06-15"), categoryId: incomeCategoryId, createdById: userId, voidedAt: new Date(), voidedById: userId, voidReason: "test fixture" }
    ] });
    const recurrence = await prisma.recurrence.create({ data: {
      householdId, description: "Pending forecast", defaultAmount: "900.00", type: "INCOME", categoryId: incomeCategoryId,
      startsOn: date("2026-06-20"), nextDueDate: date("2026-06-20"), frequency: "MONTHLY", monthlyAnchorDay: 20
    } });
    recurrenceId = recurrence.id;
    await prisma.recurrenceOccurrence.create({ data: { recurrenceId, scheduledDate: date("2026-06-20"), suggestedAmount: "900.00" } });

    const data = await getDashboardData(householdId, "2026-06");
    expect(data.summary).toMatchObject({ income: "500.25", expense: "99.99", balance: "400.26" });
    expect(data.recent.items.map((item) => item.description)).toContain("June income");
    expect(data.recent.items.map((item) => item.description)).not.toContain("Voided income");
    expect(data.summary.weeks[0]?.income).toBe("500.25");
    expect(data.summary.weeks[4]?.expense).toBe("99.99");
  });

  it("normalizes invalid month filters without accepting malformed dates", () => {
    expect(normalizeDashboardMonth("2024-02")).toBe("2024-02");
    expect(normalizeDashboardMonth("2024-13")).not.toBe("2024-13");
    expect(normalizeDashboardMonth("2024-2")).not.toBe("2024-2");
  });
});
