import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { closeMonth } from "@/modules/dashboard/application/month-close";
import { saveTransaction, voidTransaction } from "@/modules/transactions/application/commands";

const userId = randomUUID();
const suffix = randomUUID();
let householdId = "";
let incomeCategoryId = "";
let expenseCategoryId = "";
let originalTransactionId = "";

const date = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe("monthly financial close", () => {
  beforeAll(async () => {
    await prisma.$connect();
    await prisma.user.create({ data: { id: userId, name: "Close test", email: `close-${suffix}@example.invalid` } });
    const household = await prisma.household.create({ data: { name: `Close ${suffix}` } });
    householdId = household.id;
    await prisma.householdMember.create({ data: { householdId, userId, role: "OWNER" } });
    const [income, expense] = await Promise.all([
      prisma.category.create({ data: { householdId, name: "Close income", normalizedName: "close income", type: "INCOME" } }),
      prisma.category.create({ data: { householdId, name: "Close expense", normalizedName: "close expense", type: "EXPENSE" } })
    ]);
    incomeCategoryId = income.id;
    expenseCategoryId = expense.id;
  });

  afterAll(async () => {
    if (householdId) {
      await prisma.auditLog.deleteMany({ where: { householdId } });
      await prisma.transaction.deleteMany({ where: { householdId } });
      await prisma.monthClose.deleteMany({ where: { householdId } });
      await prisma.recurrenceOccurrence.deleteMany({ where: { recurrence: { householdId } } });
      await prisma.recurrence.deleteMany({ where: { householdId } });
      await prisma.category.deleteMany({ where: { householdId } });
      await prisma.householdMember.deleteMany({ where: { householdId } });
      await prisma.household.delete({ where: { id: householdId } });
    }
    await prisma.user.deleteMany({ where: { id: userId } });
  });

  it("creates an idempotent income carryover and freezes the closed month", async () => {
    const form = new FormData();
    form.set("description", "June salary"); form.set("amount", "1000.00");
    form.set("type", "INCOME"); form.set("occurredOn", "2026-06-01"); form.set("categoryId", incomeCategoryId);
    expect(await saveTransaction(householdId, userId, form)).toBe("saved");
    const original = await prisma.transaction.findFirstOrThrow({ where: { householdId, description: "June salary" } });
    originalTransactionId = original.id;
    const expense = new FormData();
    expense.set("description", "June costs"); expense.set("amount", "320.00");
    expense.set("type", "EXPENSE"); expense.set("occurredOn", "2026-06-20"); expense.set("categoryId", expenseCategoryId);
    expect(await saveTransaction(householdId, userId, expense)).toBe("saved");

    const result = await closeMonth(householdId, userId, "2026-06", "2026-12");
    expect(result).toMatchObject({ status: "closed", closingBalance: "680.00", carryoverType: "INCOME", carryoverAmount: "680.00" });
    const closeAudit = await prisma.auditLog.findFirst({ where: { householdId, module: "MONTH_CLOSE" } });
    expect(closeAudit?.actorId).toBe(userId);
    expect(closeAudit?.newValue).toMatchObject({ month: "2026-06", closingBalance: "680.00", carryoverType: "INCOME" });
    expect(await closeMonth(householdId, userId, "2026-06", "2026-12")).toMatchObject({ status: "already", closingBalance: "680.00" });

    const carryover = await prisma.transaction.findFirstOrThrow({ where: { householdId, monthClose: { closedMonth: date("2026-06-01") } } });
    expect(carryover.type).toBe("INCOME");
    expect(carryover.amount.toFixed(2)).toBe("680.00");
    expect(carryover.occurredOn).toEqual(date("2026-07-01"));
    expect(carryover.monthCloseId).not.toBeNull();

    const edit = new FormData();
    edit.set("id", originalTransactionId); edit.set("description", "Changed salary"); edit.set("amount", "1100.00");
    edit.set("type", "INCOME"); edit.set("occurredOn", "2026-06-01"); edit.set("categoryId", incomeCategoryId);
    expect(await saveTransaction(householdId, userId, edit)).toBe("periodClosed");
    expect(await voidTransaction(householdId, userId, originalTransactionId, "Correction" )).toBe("periodClosed");
  });

  it("carries a negative closing balance as an expense", async () => {
    const expense = new FormData();
    expense.set("description", "September costs"); expense.set("amount", "90.50");
    expense.set("type", "EXPENSE"); expense.set("occurredOn", "2026-09-04"); expense.set("categoryId", expenseCategoryId);
    expect(await saveTransaction(householdId, userId, expense)).toBe("saved");
    const result = await closeMonth(householdId, userId, "2026-09", "2026-12");
    expect(result).toMatchObject({ status: "closed", closingBalance: "-90.50", carryoverType: "EXPENSE", carryoverAmount: "90.50" });
    const carryover = await prisma.transaction.findFirstOrThrow({ where: { householdId, monthClose: { closedMonth: date("2026-09-01") } } });
    expect(carryover.type).toBe("EXPENSE");
    expect(carryover.amount.toFixed(2)).toBe("90.50");
    expect(carryover.occurredOn).toEqual(date("2026-10-01"));
  });

  it("does not close a month while recurring occurrences are pending", async () => {
    const recurrence = await prisma.recurrence.create({ data: {
      householdId, description: "Pending close item", defaultAmount: "20.00", type: "EXPENSE", categoryId: expenseCategoryId,
      startsOn: date("2026-08-14"), nextDueDate: date("2026-08-14"), frequency: "MONTHLY", monthlyAnchorDay: 14
    } });
    await prisma.recurrenceOccurrence.create({ data: { recurrenceId: recurrence.id, scheduledDate: date("2026-08-14"), suggestedAmount: "20.00" } });
    expect(await closeMonth(householdId, userId, "2026-08", "2026-12")).toMatchObject({ status: "pending", pendingCount: 1 });
  });

  it("does not close a month with active recurrence dates that have not been generated", async () => {
    await prisma.recurrence.create({ data: {
      householdId, description: "Ungenerated close item", defaultAmount: "20.00", type: "EXPENSE", categoryId: expenseCategoryId,
      startsOn: date("2026-07-14"), nextDueDate: date("2026-07-14"), frequency: "MONTHLY", monthlyAnchorDay: 14
    } });
    expect(await closeMonth(householdId, userId, "2026-07", "2026-12")).toMatchObject({ status: "pending", pendingCount: 1 });
  });

  it("rejects the current month", async () => {
    expect(await closeMonth(householdId, userId, "2026-12", "2026-12")).toMatchObject({ status: "notPast" });
  });
});
