import { Prisma } from "@/generated/prisma/client";
import type { FinancialType } from "@/generated/prisma/enums";

export type DailyFinancialGroup = {
  occurredOn: Date;
  type: FinancialType;
  _sum: { amount: Prisma.Decimal | null };
};

export function buildMonthlySummary(groups: DailyFinancialGroup[], month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDayDate = new Date(0);
  lastDayDate.setUTCHours(0, 0, 0, 0);
  lastDayDate.setUTCFullYear(year, monthNumber, 0);
  const daysInMonth = lastDayDate.getUTCDate();
  const weekCount = Math.ceil(daysInMonth / 7);
  const buckets = Array.from({ length: weekCount }, (_, index) => {
    const start = index * 7 + 1;
    const end = Math.min(start + 6, daysInMonth);
    return {
      label: `${start}-${end}`,
      income: new Prisma.Decimal(0),
      expense: new Prisma.Decimal(0)
    };
  });
  let income = new Prisma.Decimal(0);
  let expense = new Prisma.Decimal(0);
  for (const group of groups) {
    const amount = group._sum.amount ?? new Prisma.Decimal(0);
    const day = group.occurredOn.getUTCDate();
    const bucket = buckets[Math.floor((day - 1) / 7)];
    if (group.type === "INCOME") {
      income = income.plus(amount);
      if (bucket) bucket.income = bucket.income.plus(amount);
    } else {
      expense = expense.plus(amount);
      if (bucket) bucket.expense = bucket.expense.plus(amount);
    }
  }
  const maximum = buckets.reduce((max, bucket) => {
    const weekMax = Prisma.Decimal.max(bucket.income, bucket.expense);
    return Prisma.Decimal.max(max, weekMax);
  }, new Prisma.Decimal(0));
  return {
    income: income.toFixed(2),
    expense: expense.toFixed(2),
    balance: income.minus(expense).toFixed(2),
    isNonNegative: income.gte(expense),
    weeks: buckets.map((bucket) => ({
      label: bucket.label,
      income: bucket.income.toFixed(2),
      expense: bucket.expense.toFixed(2),
      incomePercent: maximum.gt(0) ? bucket.income.div(maximum).mul(100).toDecimalPlaces(2).toNumber() : 0,
      expensePercent: maximum.gt(0) ? bucket.expense.div(maximum).mul(100).toDecimalPlaces(2).toNumber() : 0
    }))
  };
}
