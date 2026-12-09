import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { addCivilDays, nextOccurrenceDate } from "@/modules/recurrences/domain/calendar";
import { changeRecurrenceStatus, confirmOccurrence, createRecurrence, generateUpcoming, skipOccurrence } from "@/modules/recurrences/application/service";
import { currentCivilDate } from "@/modules/transactions/domain/financial-input";

const suffix = randomUUID();
const userId = randomUUID();
let householdId = "";
let categoryId = "";
const recurrenceIds: string[] = [];

describe("recurrence generation and occurrence ledger", () => {
  beforeAll(async () => {
    await prisma.$connect();
    await prisma.user.create({ data: { id: userId, name: "Recurrence test", email: `recurrence-${suffix}@example.invalid` } });
    const household = await prisma.household.create({ data: { name: `Recurrence ${suffix}` } });
    householdId = household.id;
    await prisma.householdMember.create({ data: { householdId, userId, role: "OWNER" } });
    const category = await prisma.category.create({ data: { householdId, name: "Recurring bill", normalizedName: "recurring bill", type: "EXPENSE" } });
    categoryId = category.id;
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

  it("materializes an anchored monthly schedule once and atomically confirms one transaction under retries", async () => {
    const year = Number(currentCivilDate().slice(0, 4)) + 1;
    const startsOn = `${year}-01-31`;
    const endsOn = `${year}-03-31`;
    const form = new FormData();
    form.set("description", "Monthly test bill"); form.set("amount", "125,00");
    form.set("type", "EXPENSE"); form.set("categoryId", categoryId);
    form.set("frequency", "MONTHLY"); form.set("startsOn", startsOn); form.set("endsOn", endsOn);
    expect(await createRecurrence(householdId, form)).toBe("saved");
    const recurrence = await prisma.recurrence.findFirst({ where: { householdId, description: "Monthly test bill" } });
    expect(recurrence?.monthlyAnchorDay).toBe(31);
    recurrenceIds.push(recurrence!.id);
    const expectedDates = [startsOn, nextOccurrenceDate(startsOn, "MONTHLY", null, 31)!, `${year}-03-31`];
    const occurrences = await prisma.recurrenceOccurrence.findMany({ where: { recurrenceId: recurrence!.id }, orderBy: { scheduledDate: "asc" } });
    expect(occurrences.map((item) => item.scheduledDate.toISOString().slice(0, 10))).toEqual(expectedDates);
    expect(recurrence?.status).toBe("ENDED");

    const first = occurrences[0]!;
    const results = await Promise.all([
      confirmOccurrence(householdId, userId, first.id, "130,25"),
      confirmOccurrence(householdId, userId, first.id, "130,25")
    ]);
    expect(results).toContain("confirmed");
    expect(results.every((result) => ["confirmed", "closed", "already"].includes(result))).toBe(true);
    expect(await confirmOccurrence(householdId, userId, first.id, "130,25")).toBe("already");
    const transactions = await prisma.transaction.findMany({ where: { occurrenceId: first.id } });
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.amount.toFixed(2)).toBe("130.25");
    const confirmed = await prisma.recurrenceOccurrence.findUnique({ where: { id: first.id } });
    expect(confirmed?.confirmedById).toBe(userId);
    expect(confirmed?.confirmedAt).toBeTruthy();

    const last = occurrences[2]!;
    expect(await skipOccurrence(householdId, last.id)).toBe(true);
    expect(await skipOccurrence(householdId, last.id)).toBe(false);
    expect(await confirmOccurrence(householdId, userId, last.id, "")).toBe("closed");
    expect(await prisma.transaction.count({ where: { occurrenceId: last.id } })).toBe(0);
  });

  it("repeats generation without duplicate rows and enforces pause/resume/end states", async () => {
    const startsOn = addCivilDays(currentCivilDate(), 1)!;
    const form = new FormData();
    form.set("description", "Weekly test bill"); form.set("amount", "20.00");
    form.set("type", "EXPENSE"); form.set("categoryId", categoryId);
    form.set("frequency", "WEEKLY"); form.set("startsOn", startsOn);
    expect(await createRecurrence(householdId, form)).toBe("saved");
    const recurrence = await prisma.recurrence.findFirst({ where: { householdId, description: "Weekly test bill" } });
    recurrenceIds.push(recurrence!.id);
    const initialCount = await prisma.recurrenceOccurrence.count({ where: { recurrenceId: recurrence!.id } });
    expect(initialCount).toBeGreaterThan(0);
    expect(await generateUpcoming(householdId)).toBe(0);
    expect(await prisma.recurrenceOccurrence.count({ where: { recurrenceId: recurrence!.id } })).toBe(initialCount);
    expect(await changeRecurrenceStatus(householdId, recurrence!.id, "pause")).toBe(true);
    expect(await changeRecurrenceStatus(householdId, recurrence!.id, "pause")).toBe(false);
    expect(await changeRecurrenceStatus(householdId, recurrence!.id, "resume")).toBe(true);
    expect(await changeRecurrenceStatus(householdId, recurrence!.id, "end")).toBe(true);
    expect(await changeRecurrenceStatus(householdId, recurrence!.id, "resume")).toBe(false);
  });

  it("serializes concurrent generation of the same recurrence", async () => {
    const startsOn = addCivilDays(currentCivilDate(), 1)!;
    const through = addCivilDays(currentCivilDate(), 10)!;
    const recurrence = await prisma.recurrence.create({ data: {
      householdId, description: "Concurrent daily fixture", defaultAmount: "5.00", type: "EXPENSE",
      categoryId, startsOn: new Date(`${startsOn}T00:00:00.000Z`), nextDueDate: new Date(`${startsOn}T00:00:00.000Z`),
      frequency: "DAILY"
    } });
    recurrenceIds.push(recurrence.id);
    const results = await Promise.all([generateUpcoming(householdId, through), generateUpcoming(householdId, through)]);
    expect(results.reduce((sum, count) => sum + count, 0)).toBe(10);
    expect(await prisma.recurrenceOccurrence.count({ where: { recurrenceId: recurrence.id } })).toBe(10);
  });
});
