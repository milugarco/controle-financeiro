import "server-only";
import { AuditAction, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { carryoverForBalance, isCloseableMonth, nextCivilMonth } from "@/modules/dashboard/domain/month-close";
import { writeAuditEvent } from "@/modules/audit/application/write-audit";

export type CloseMonthResult =
  | { status: "closed"; closingBalance: string; carryoverType: "INCOME" | "EXPENSE" | null; carryoverAmount: string | null; nextMonth: string }
  | { status: "already"; closingBalance: string; nextMonth: string }
  | { status: "pending"; pendingCount: number }
  | { status: "invalid" }
  | { status: "notPast" }
  | { status: "missing" };

const monthDate = (month: string) => new Date(`${month}-01T00:00:00.000Z`);
const civilDate = (month: string) => monthDate(month);

async function systemCategory(tx: Prisma.TransactionClient, householdId: string, type: "INCOME" | "EXPENSE") {
  const existing = await tx.category.findFirst({ where: { householdId, type, isSystem: true } });
  if (existing) {
    if (!existing.isActive) return tx.category.update({ where: { id: existing.id }, data: { isActive: true } });
    return existing;
  }

  const baseName = type === "INCOME" ? "Saldo transportado" : "Saldo devedor transportado";
  for (let index = 0; index < 1000; index += 1) {
    const name = index === 0 ? baseName : `${baseName} (${index + 1})`;
    const normalizedName = name.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
    const conflict = await tx.category.findUnique({ where: { householdId_type_normalizedName: { householdId, type, normalizedName } }, select: { id: true } });
    if (conflict) continue;
    return tx.category.create({ data: { householdId, type, name, normalizedName, isSystem: true } });
  }
  throw new Error("Could not allocate the system carryover category");
}

export async function closeMonth(householdId: string, userId: string, month: string, currentMonth: string): Promise<CloseMonthResult> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return { status: "invalid" };
  if (!isCloseableMonth(month, currentMonth)) return { status: "notPast" };
  const nextMonth = nextCivilMonth(month);
  if (!nextMonth) return { status: "invalid" };
  const start = monthDate(month);
  const end = monthDate(nextMonth);

  return prisma.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "Household" WHERE "id" = ${householdId}::uuid FOR UPDATE
    `;
    if (locked.length !== 1) return { status: "missing" } as const;

    const existing = await tx.monthClose.findUnique({
      where: { householdId_closedMonth: { householdId, closedMonth: start } },
      select: { closingBalance: true }
    });
    if (existing) return { status: "already", closingBalance: existing.closingBalance.toFixed(2), nextMonth } as const;

    const [pendingOccurrences, notGenerated] = await Promise.all([tx.recurrenceOccurrence.findMany({
      where: { recurrence: { householdId }, status: "PENDING", scheduledDate: { gte: start, lt: end } },
      select: { recurrenceId: true }
    }), tx.recurrence.findMany({
      where: { householdId, status: "ACTIVE", nextDueDate: { gte: start, lt: end } },
      select: { id: true }
    })]);
    const pendingRecurrenceIds = new Set(pendingOccurrences.map((occurrence) => occurrence.recurrenceId));
    for (const recurrence of notGenerated) pendingRecurrenceIds.add(recurrence.id);
    const pendingCount = pendingRecurrenceIds.size;
    if (pendingCount > 0) return { status: "pending", pendingCount } as const;

    const totals = await tx.transaction.groupBy({
      by: ["type"],
      where: { householdId, voidedAt: null, occurredOn: { gte: start, lt: end } },
      _sum: { amount: true }
    });
    const income = totals.find((group) => group.type === "INCOME")?._sum.amount ?? new Prisma.Decimal(0);
    const expense = totals.find((group) => group.type === "EXPENSE")?._sum.amount ?? new Prisma.Decimal(0);
    const balance = income.minus(expense);
    const carryover = carryoverForBalance(balance);
    const close = await tx.monthClose.create({
      data: { householdId, closedMonth: start, closingBalance: balance, closedById: userId },
      select: { id: true }
    });

    let carryoverId: string | null = null;
    if (carryover) {
      const category = await systemCategory(tx, householdId, carryover.type);
      const description = `${carryover.type === "INCOME" ? "Saldo transportado" : "Saldo devedor transportado"} de ${month}`;
      const carry = await tx.transaction.create({ data: {
        householdId,
        description,
        amount: new Prisma.Decimal(carryover.amount),
        type: carryover.type,
        occurredOn: civilDate(nextMonth),
        categoryId: category.id,
        createdById: userId,
        monthCloseId: close.id,
        notes: "Lançamento gerado automaticamente no fechamento do mês."
      }, select: { id: true } });
      carryoverId = carry.id;
    }

    await writeAuditEvent(tx, { householdId, actorId: userId, action: AuditAction.CLOSED, module: "MONTH_CLOSE", entityType: "MonthClose", entityId: close.id, newValue: { month, closingBalance: balance.toFixed(2), nextMonth, carryoverType: carryover?.type ?? null, carryoverAmount: carryover?.amount ?? "0.00", carryoverTransactionId: carryoverId } });

    return {
      status: "closed",
      closingBalance: balance.toFixed(2),
      carryoverType: carryover?.type ?? null,
      carryoverAmount: carryover?.amount ?? null,
      nextMonth
    } as const;
  }, { maxWait: 10000, timeout: 20000 });
}
