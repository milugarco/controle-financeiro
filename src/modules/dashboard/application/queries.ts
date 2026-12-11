import "server-only";
import { prisma } from "@/lib/prisma";
import { buildMonthlySummary } from "@/modules/dashboard/domain/summary";
import { currentCivilDate, parseCivilDate } from "@/modules/transactions/domain/financial-input";

export async function listRecentTransactions(householdId: string, cursor?: string) {
  const rows = await prisma.transaction.findMany({
    where: { householdId, voidedAt: null },
    orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take: 6,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, description: true, amount: true, type: true, occurredOn: true, category: { select: { name: true } } }
  });
  const hasMore = rows.length > 5;
  const items = rows.slice(0, 5).map((item) => ({
    id: item.id,
    description: item.description,
    amount: item.amount.toFixed(2),
    type: item.type,
    date: item.occurredOn.toISOString().slice(0, 10),
    category: item.category
  }));
  return { items, nextCursor: hasMore ? items.at(-1)?.id : undefined };
}

export function normalizeDashboardMonth(input?: string) {
  const current = currentCivilDate().slice(0, 7);
  if (!input || !/^\d{4}-(0[1-9]|1[0-2])$/.test(input)) return current;
  const year = Number(input.slice(0, 4));
  if (year < 1900 || year > 9998 || !parseCivilDate(`${input}-01`)) return current;
  return input;
}

function monthBounds(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const startText = `${month}-01`;
  const nextDate = new Date(0);
  nextDate.setUTCHours(0, 0, 0, 0);
  nextDate.setUTCFullYear(year, monthNumber, 1);
  const endText = `${String(nextDate.getUTCFullYear()).padStart(4, "0")}-${String(nextDate.getUTCMonth() + 1).padStart(2, "0")}-01`;
  return { start: new Date(`${startText}T00:00:00.000Z`), end: new Date(`${endText}T00:00:00.000Z`) };
}

export async function getDashboardData(householdId: string, month: string) {
  const range = monthBounds(month);
  const [groups, recent, monthClose, pendingOccurrences, ungeneratedRecurrences] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["occurredOn", "type"],
      where: { householdId, voidedAt: null, occurredOn: { gte: range.start, lt: range.end } },
      _sum: { amount: true },
      orderBy: { occurredOn: "asc" }
    }),
    listRecentTransactions(householdId),
    prisma.monthClose.findUnique({
      where: { householdId_closedMonth: { householdId, closedMonth: range.start } },
      select: { closingBalance: true, closedAt: true }
    }),
    prisma.recurrenceOccurrence.findMany({
      where: { recurrence: { householdId }, status: "PENDING", scheduledDate: { gte: range.start, lt: range.end } },
      select: { recurrenceId: true }
    }),
    prisma.recurrence.findMany({
      where: { householdId, status: "ACTIVE", nextDueDate: { gte: range.start, lt: range.end } },
      select: { id: true }
    })
  ]);
  const pendingRecurrenceIds = new Set(pendingOccurrences.map((occurrence) => occurrence.recurrenceId));
  for (const recurrence of ungeneratedRecurrences) pendingRecurrenceIds.add(recurrence.id);
  return {
    month,
    summary: buildMonthlySummary(groups, month),
    monthClose: monthClose ? { closingBalance: monthClose.closingBalance.toFixed(2), closedAt: monthClose.closedAt.toISOString() } : null,
    pendingOccurrences: pendingRecurrenceIds.size,
    recent
  };
}
