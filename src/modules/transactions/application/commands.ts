import "server-only";
import { randomUUID } from "node:crypto";
import { FinancialType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeCategoryName, parseAmountInput, parseCivilDate } from "@/modules/transactions/domain/financial-input";

const text = (value: FormDataEntryValue | null, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const typeFrom = (value: FormDataEntryValue | null) => value === FinancialType.INCOME || value === FinancialType.EXPENSE ? value : null;
const categoryName = (value: string) => value.length > 0 && value.length <= 60 && normalizeCategoryName(value).length <= 60;

export async function saveCategory(householdId: string, data: FormData) {
  const name = text(data.get("name"), 61); const type = typeFrom(data.get("type"));
  if (!categoryName(name) || !type) return "invalid" as const;
  const id = text(data.get("id"), 36);
  try {
    if (id) {
      const result = await prisma.category.updateMany({ where: { id, householdId }, data: { name, normalizedName: normalizeCategoryName(name) } });
      return result.count ? "saved" as const : "missing" as const;
    }
    await prisma.category.create({ data: { id: randomUUID(), householdId, name, normalizedName: normalizeCategoryName(name), type } });
    return "saved" as const;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return "duplicate" as const;
    throw error;
  }
}

export async function setCategoryActive(householdId: string, id: string, active: boolean) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  const result = await prisma.category.updateMany({ where: { id, householdId }, data: { isActive: active } });
  return result.count === 1;
}

export async function saveTransaction(householdId: string, userId: string, data: FormData) {
  const id = text(data.get("id"), 36); const description = text(data.get("description"), 121);
  const categoryId = text(data.get("categoryId"), 36); const type = typeFrom(data.get("type"));
  const amount = parseAmountInput(text(data.get("amount"), 32)); const date = parseCivilDate(text(data.get("occurredOn"), 10));
  const notes = text(data.get("notes"), 1001); const dateOnly = date ? new Date(`${date}T00:00:00.000Z`) : null;
  if (!description || description.length > 120 || !categoryId.match(/^[0-9a-f-]{36}$/i) || !type || !amount || !dateOnly || notes.length > 1000) return "invalid" as const;
  return prisma.$transaction(async (tx) => {
    const category = await tx.category.findFirst({ where: { id: categoryId, householdId, type, isActive: true }, select: { id: true } });
    if (!category) return "category" as const;
    if (id) {
      const result = await tx.transaction.updateMany({
        where: { id, householdId, voidedAt: null },
        data: { description, amount: new Prisma.Decimal(amount), type, occurredOn: dateOnly, notes: notes || null, categoryId }
      });
      return result.count ? "saved" as const : "missing" as const;
    }
    await tx.transaction.create({ data: {
      id: randomUUID(), householdId, description, amount: new Prisma.Decimal(amount), type,
      occurredOn: dateOnly, notes: notes || null, categoryId, createdById: userId
    } });
    return "saved" as const;
  }, { maxWait: 3000, timeout: 5000 });
}

export async function voidTransaction(householdId: string, userId: string, id: string, reason: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !reason.trim() || reason.trim().length > 250) return false;
  const result = await prisma.transaction.updateMany({
    where: { id, householdId, voidedAt: null },
    data: { voidedAt: new Date(), voidedById: userId, voidReason: reason.trim() }
  });
  return result.count === 1;
}
