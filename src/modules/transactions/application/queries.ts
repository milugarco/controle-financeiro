import "server-only";
import { prisma } from "@/lib/prisma";
import type { FinancialType } from "@/generated/prisma/enums";

export async function listCategories(householdId: string) {
  return prisma.category.findMany({
    where: { householdId, isSystem: false },
    orderBy: [{ isActive: "desc" }, { type: "asc" }, { normalizedName: "asc" }],
    select: { id: true, name: true, type: true, isActive: true }
  });
}

export async function listTransactions(input: {
  householdId: string; query?: string; type?: FinancialType; categoryId?: string;
  from?: Date; to?: Date; includeVoided: boolean; cursor?: string;
}) {
  const rows = await prisma.transaction.findMany({
    where: {
      householdId: input.householdId,
      voidedAt: input.includeVoided ? undefined : null,
      type: input.type,
      categoryId: input.categoryId,
      occurredOn: { gte: input.from, lte: input.to },
      description: input.query ? { contains: input.query, mode: "insensitive" } : undefined
    },
    orderBy: [{ occurredOn: "desc" }, { id: "desc" }],
    take: 51,
    ...(input.cursor ? { skip: 1, cursor: { id: input.cursor } } : {}),
    select: {
      id: true, description: true, amount: true, type: true, occurredOn: true,
      category: { select: { name: true } }, voidedAt: true, voidReason: true, monthCloseId: true
    }
  });
  const hasMore = rows.length > 50;
  const items = rows.slice(0, 50);
  return { items: items.map((row) => ({ ...row, amount: row.amount.toFixed(2), date: row.occurredOn.toISOString().slice(0, 10) })), nextCursor: hasMore ? items.at(-1)?.id : undefined };
}

export async function getTransaction(householdId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const row = await prisma.transaction.findFirst({
    where: { id, householdId, voidedAt: null, monthCloseId: null },
    select: { id: true, description: true, amount: true, type: true, occurredOn: true, notes: true, categoryId: true }
  });
  return row ? { ...row, amount: row.amount.toFixed(2), date: row.occurredOn.toISOString().slice(0, 10) } : null;
}
