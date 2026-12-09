import "server-only";
import { Prisma, RecurrenceFrequency, RecurrenceStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { addCivilDays, nextOccurrenceDate } from "@/modules/recurrences/domain/calendar";
import { currentCivilDate, parseAmountInput, parseCivilDate } from "@/modules/transactions/domain/financial-input";

type LockedRecurrence = {
  id: string;
  householdId: string;
  description: string;
  defaultAmount: Prisma.Decimal;
  type: "INCOME" | "EXPENSE";
  categoryId: string;
  nextDueDate: Date;
  frequency: RecurrenceFrequency;
  intervalDays: number | null;
  monthlyAnchorDay: number | null;
  endsOn: Date | null;
  status: RecurrenceStatus;
};

const asCivil = (value: Date) => value.toISOString().slice(0, 10);
const asDate = (value: string) => new Date(`${value}T00:00:00.000Z`);
const rawText = (form: FormData, key: string, max: number) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};
const validId = (value: string) => /^[0-9a-f-]{36}$/i.test(value);

async function generateLocked(tx: Prisma.TransactionClient, householdId: string, recurrenceId: string, through: string) {
  const [recurrence] = await tx.$queryRaw<LockedRecurrence[]>(Prisma.sql`
    SELECT "id", "householdId", "description", "defaultAmount", "type", "categoryId", "nextDueDate",
           "frequency", "intervalDays", "monthlyAnchorDay", "endsOn", "status"
    FROM "Recurrence"
    WHERE "id" = ${recurrenceId}::uuid AND "householdId" = ${householdId}::uuid
    FOR UPDATE
  `);
  if (!recurrence || recurrence.status !== RecurrenceStatus.ACTIVE) return 0;

  let nextDate = asCivil(recurrence.nextDueDate);
  const endDate = recurrence.endsOn ? asCivil(recurrence.endsOn) : null;
  const dueDates: string[] = [];
  for (let count = 0; count < 366 && nextDate <= through && (!endDate || nextDate <= endDate); count += 1) {
    dueDates.push(nextDate);
    const advanced = nextOccurrenceDate(nextDate, recurrence.frequency, recurrence.intervalDays, recurrence.monthlyAnchorDay);
    if (!advanced) throw new Error("Invalid recurrence calendar configuration");
    nextDate = advanced;
  }

  if (dueDates.length) {
    await tx.recurrenceOccurrence.createMany({
      data: dueDates.map((scheduledDate) => ({
        recurrenceId: recurrence.id,
        scheduledDate: asDate(scheduledDate),
        suggestedAmount: recurrence.defaultAmount
      })),
      skipDuplicates: true
    });
  }

  const ended = Boolean(endDate && nextDate > endDate);
  if (!dueDates.length && !ended) return 0;
  await tx.recurrence.update({
    where: { id: recurrence.id },
    data: { nextDueDate: asDate(nextDate), ...(ended ? { status: RecurrenceStatus.ENDED } : {}) }
  });
  return dueDates.length;
}

export async function createRecurrence(householdId: string, form: FormData) {
  const description = rawText(form, "description", 121);
  const amount = parseAmountInput(rawText(form, "amount", 32));
  const type = form.get("type");
  const categoryId = rawText(form, "categoryId", 36);
  const frequency = form.get("frequency");
  const startsOn = parseCivilDate(rawText(form, "startsOn", 10));
  const rawEnd = rawText(form, "endsOn", 10);
  const endsOn = rawEnd ? parseCivilDate(rawEnd) : null;
  const intervalText = rawText(form, "intervalDays", 3);
  const intervalDays = intervalText ? Number(intervalText) : null;

  if (!description || description.length > 120 || !amount || !validId(categoryId)) return "invalid" as const;
  if (type !== "INCOME" && type !== "EXPENSE") return "invalid" as const;
  if (!Object.values(RecurrenceFrequency).includes(frequency as RecurrenceFrequency)) return "invalid" as const;
  if (!startsOn || (rawEnd && !endsOn) || (endsOn && endsOn < startsOn)) return "invalid" as const;
  if (startsOn < currentCivilDate()) return "past" as const;
  if (frequency === RecurrenceFrequency.CUSTOM && (!Number.isInteger(intervalDays) || !intervalDays || intervalDays < 1 || intervalDays > 365)) return "invalid" as const;

  return prisma.$transaction(async (tx) => {
    const category = await tx.category.findFirst({ where: { id: categoryId, householdId, type, isActive: true }, select: { id: true } });
    if (!category) return "category" as const;
    const startDate = asDate(startsOn);
    const recurrence = await tx.recurrence.create({
      data: {
        householdId, description, defaultAmount: new Prisma.Decimal(amount), type, categoryId,
        startsOn: startDate, endsOn: endsOn ? asDate(endsOn) : null, nextDueDate: startDate,
        frequency: frequency as RecurrenceFrequency,
        intervalDays: frequency === RecurrenceFrequency.CUSTOM ? intervalDays : null,
        monthlyAnchorDay: frequency === RecurrenceFrequency.MONTHLY ? Number(startsOn.slice(-2)) : null
      },
      select: { id: true }
    });
    const horizon = addCivilDays(currentCivilDate(), 365);
    if (horizon) await generateLocked(tx, householdId, recurrence.id, horizon);
    return "saved" as const;
  }, { maxWait: 10000, timeout: 20000 });
}

export async function generateUpcoming(householdId: string, throughDate?: string) {
  const today = currentCivilDate();
  const maxHorizon = addCivilDays(today, 365) ?? today;
  const horizon = throughDate ?? maxHorizon;
  if (!parseCivilDate(horizon) || horizon < today || horizon > maxHorizon) return 0;
  const ids = await prisma.recurrence.findMany({
    where: { householdId, status: RecurrenceStatus.ACTIVE, nextDueDate: { lte: asDate(horizon) } },
    orderBy: [{ nextDueDate: "asc" }, { id: "asc" }], take: 100, select: { id: true }
  });
  let count = 0;
  for (const recurrence of ids) {
    count += await prisma.$transaction((tx) => generateLocked(tx, householdId, recurrence.id, horizon), { maxWait: 10000, timeout: 20000 });
  }
  return count;
}

export async function listRecurrenceData(householdId: string) {
  const today = currentCivilDate();
  const through = addCivilDays(today, 90) ?? today;
  const [recurrences, occurrences] = await Promise.all([
    prisma.recurrence.findMany({
      where: { householdId }, orderBy: [{ status: "asc" }, { nextDueDate: "asc" }], take: 100,
      select: { id: true, description: true, defaultAmount: true, type: true, categoryId: true, frequency: true, intervalDays: true, monthlyAnchorDay: true, startsOn: true, endsOn: true, nextDueDate: true, status: true, category: { select: { name: true } } }
    }),
    prisma.recurrenceOccurrence.findMany({
      where: {
        recurrence: { householdId }, scheduledDate: { lte: asDate(through) },
        OR: [{ scheduledDate: { gte: asDate(today) } }, { status: "PENDING" }]
      },
      orderBy: [{ scheduledDate: "asc" }, { id: "asc" }], take: 300,
      select: { id: true, scheduledDate: true, status: true, suggestedAmount: true, confirmedAmount: true, recurrence: { select: { id: true, description: true, type: true, category: { select: { name: true } } } } }
    })
  ]);
  return {
    recurrences: recurrences.map((item) => ({ ...item, defaultAmount: item.defaultAmount.toFixed(2), startsOn: asCivil(item.startsOn), endsOn: item.endsOn ? asCivil(item.endsOn) : null, nextDueDate: asCivil(item.nextDueDate) })),
    occurrences: occurrences.map((item) => ({ ...item, scheduledDate: asCivil(item.scheduledDate), suggestedAmount: item.suggestedAmount.toFixed(2), confirmedAmount: item.confirmedAmount?.toFixed(2) ?? null }))
  };
}

export async function confirmOccurrence(householdId: string, userId: string, occurrenceId: string, rawAmount: string) {
  if (!validId(occurrenceId)) return "invalid" as const;
  const amountText = rawAmount.trim();
  const amount = amountText ? parseAmountInput(amountText) : null;
  if (amountText && !amount) return "invalid" as const;
  return prisma.$transaction(async (tx) => {
    const occurrence = await tx.recurrenceOccurrence.findFirst({
      where: { id: occurrenceId, recurrence: { householdId } },
      select: { id: true, status: true, scheduledDate: true, suggestedAmount: true, recurrence: { select: { householdId: true, description: true, type: true, categoryId: true } } }
    });
    if (!occurrence) return "missing" as const;
    if (occurrence.status === "CONFIRMED") return "already" as const;
    if (occurrence.status !== "PENDING") return "closed" as const;
    const category = await tx.category.findFirst({ where: { id: occurrence.recurrence.categoryId, householdId, type: occurrence.recurrence.type, isActive: true }, select: { id: true } });
    if (!category) return "category" as const;
    const confirmedAmount = amount ? new Prisma.Decimal(amount) : occurrence.suggestedAmount;
    const claimed = await tx.recurrenceOccurrence.updateMany({
      where: { id: occurrence.id, status: "PENDING", recurrence: { householdId } },
      data: { status: "CONFIRMED", confirmedAmount, confirmedById: userId, confirmedAt: new Date() }
    });
    if (!claimed.count) return "closed" as const;
    await tx.transaction.create({
      data: {
        householdId, description: occurrence.recurrence.description, amount: confirmedAmount,
        type: occurrence.recurrence.type, occurredOn: occurrence.scheduledDate,
        categoryId: category.id, createdById: userId, occurrenceId: occurrence.id
      }
    });
    return "confirmed" as const;
  }, { maxWait: 10000, timeout: 20000 });
}

export async function skipOccurrence(householdId: string, occurrenceId: string) {
  if (!validId(occurrenceId)) return false;
  const result = await prisma.recurrenceOccurrence.updateMany({
    where: { id: occurrenceId, status: "PENDING", recurrence: { householdId } },
    data: { status: "SKIPPED" }
  });
  return result.count === 1;
}

export async function changeRecurrenceStatus(householdId: string, recurrenceId: string, action: "pause" | "resume" | "end") {
  if (!validId(recurrenceId)) return false;
  const where = action === "pause"
    ? { id: recurrenceId, householdId, status: RecurrenceStatus.ACTIVE }
    : action === "resume"
      ? { id: recurrenceId, householdId, status: RecurrenceStatus.PAUSED }
      : { id: recurrenceId, householdId, status: { not: RecurrenceStatus.ENDED } };
  const status = action === "pause" ? RecurrenceStatus.PAUSED : action === "resume" ? RecurrenceStatus.ACTIVE : RecurrenceStatus.ENDED;
  const result = await prisma.recurrence.updateMany({ where, data: { status } });
  return result.count === 1;
}
