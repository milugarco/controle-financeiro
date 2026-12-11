import "server-only";
import type { Prisma } from "@/generated/prisma/client";

export async function lockHouseholdForFinancialWrite(tx: Prisma.TransactionClient, householdId: string) {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT "id" FROM "Household" WHERE "id" = ${householdId}::uuid FOR SHARE
  `;
  return rows.length === 1;
}

export async function transactionPeriodIsClosed(tx: Prisma.TransactionClient, householdId: string, civilDate: string) {
  const closedMonth = new Date(`${civilDate.slice(0, 7)}-01T00:00:00.000Z`);
  const close = await tx.monthClose.findUnique({
    where: { householdId_closedMonth: { householdId, closedMonth } },
    select: { id: true }
  });
  return close !== null;
}
