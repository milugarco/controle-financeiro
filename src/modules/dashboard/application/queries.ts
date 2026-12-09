import "server-only";
import { prisma } from "@/lib/prisma";
import { buildMonthlySummary } from "@/modules/dashboard/domain/summary";
import { currentCivilDate, parseCivilDate } from "@/modules/transactions/domain/financial-input";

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
  const [groups, recent] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["occurredOn", "type"],
      where: { householdId, voidedAt: null, occurredOn: { gte: range.start, lt: range.end } },
      _sum: { amount: true },
      orderBy: { occurredOn: "asc" }
    }),
    prisma.transaction.findMany({
      where: { householdId, voidedAt: null },
      orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      take: 8,
      select: { id: true, description: true, amount: true, type: true, occurredOn: true, category: { select: { name: true } } }
    })
  ]);
  return {
    month,
    summary: buildMonthlySummary(groups, month),
    recent: recent.map((item) => ({
      ...item,
      amount: item.amount.toFixed(2),
      date: item.occurredOn.toISOString().slice(0, 10)
    }))
  };
}
