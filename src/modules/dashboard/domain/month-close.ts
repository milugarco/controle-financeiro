import { Prisma } from "@/generated/prisma/client";

export type Carryover = { type: "INCOME" | "EXPENSE"; amount: string };

export function carryoverForBalance(balance: Prisma.Decimal): Carryover | null {
  if (balance.isZero()) return null;
  return {
    type: balance.isPositive() ? "INCOME" : "EXPENSE",
    amount: balance.abs().toFixed(2)
  };
}

function validMonth(month: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && Number(month.slice(0, 4)) >= 1900 && Number(month.slice(0, 4)) <= 9998;
}

export function isCloseableMonth(month: string, currentMonth: string) {
  return validMonth(month) && validMonth(currentMonth) && month < currentMonth;
}

export function nextCivilMonth(month: string) {
  if (!validMonth(month)) return null;
  const year = Number(month.slice(0, 4));
  const monthNumber = Number(month.slice(5, 7));
  const nextYear = monthNumber === 12 ? year + 1 : year;
  const nextMonth = monthNumber === 12 ? 1 : monthNumber + 1;
  if (nextYear > 9999) return null;
  return `${String(nextYear).padStart(4, "0")}-${String(nextMonth).padStart(2, "0")}`;
}
