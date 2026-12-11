import "server-only";
import { randomUUID } from "node:crypto";
import { AuditAction, FinancialType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeCategoryName, parseAmountInput, parseCivilDate } from "@/modules/transactions/domain/financial-input";
import { lockHouseholdForFinancialWrite, transactionPeriodIsClosed } from "@/modules/transactions/application/period-lock";
import { transactionAuditSnapshot, writeAuditEvent } from "@/modules/audit/application/write-audit";

const text = (value: FormDataEntryValue | null, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const typeFrom = (value: FormDataEntryValue | null) => value === FinancialType.INCOME || value === FinancialType.EXPENSE ? value : null;
const categoryName = (value: string) => value.length > 0 && value.length <= 60 && normalizeCategoryName(value).length <= 60;

export async function saveCategory(householdId: string, actorId: string, data: FormData) {
  const name = text(data.get("name"), 61); const type = typeFrom(data.get("type"));
  if (!categoryName(name) || !type) return "invalid" as const;
  const id = text(data.get("id"), 36);
  try {
    const saved = await prisma.$transaction(async (tx) => {
      if (id) {
        const existing = await tx.category.findFirst({ where: { id, householdId, isSystem: false }, select: { name: true, type: true, isActive: true } });
        if (!existing) return false;
        const result = await tx.category.updateMany({ where: { id, householdId, isSystem: false }, data: { name, normalizedName: normalizeCategoryName(name) } });
        if (result.count) await writeAuditEvent(tx, { householdId, actorId, action: AuditAction.UPDATED, module: "CATEGORIES", entityType: "Category", entityId: id, oldValue: { name: existing.name, type: existing.type, isActive: existing.isActive }, newValue: { name, type: existing.type, isActive: existing.isActive } });
        return result.count === 1;
      }
      const category = await tx.category.create({ data: { id: randomUUID(), householdId, name, normalizedName: normalizeCategoryName(name), type } });
      await writeAuditEvent(tx, { householdId, actorId, action: AuditAction.CREATED, module: "CATEGORIES", entityType: "Category", entityId: category.id, newValue: { name, type, isActive: true } });
      return true;
    });
    return saved ? "saved" as const : "missing" as const;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return "duplicate" as const;
    throw error;
  }
}

export async function setCategoryActive(householdId: string, actorId: string, id: string, active: boolean) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return false;
  return prisma.$transaction(async (tx) => {
    const current = await tx.category.findFirst({ where: { id, householdId, isSystem: false }, select: { name: true, type: true, isActive: true } });
    if (!current || current.isActive === active) return false;
    const result = await tx.category.updateMany({ where: { id, householdId, isSystem: false }, data: { isActive: active } });
    if (!result.count) return false;
    await writeAuditEvent(tx, { householdId, actorId, action: active ? AuditAction.ACTIVATED : AuditAction.DEACTIVATED, module: "CATEGORIES", entityType: "Category", entityId: id, oldValue: { ...current }, newValue: { ...current, isActive: active } });
    return true;
  });
}

export async function saveTransaction(householdId: string, userId: string, data: FormData) {
  const id = text(data.get("id"), 36); const description = text(data.get("description"), 121);
  const categoryId = text(data.get("categoryId"), 36); const type = typeFrom(data.get("type"));
  const amount = parseAmountInput(text(data.get("amount"), 32)); const date = parseCivilDate(text(data.get("occurredOn"), 10));
  const notes = text(data.get("notes"), 1001); const dateOnly = date ? new Date(`${date}T00:00:00.000Z`) : null;
  if (!description || description.length > 120 || !categoryId.match(/^[0-9a-f-]{36}$/i) || !type || !amount || !date || !dateOnly || notes.length > 1000) return "invalid" as const;
  return prisma.$transaction(async (tx) => {
    if (!await lockHouseholdForFinancialWrite(tx, householdId)) return "missing" as const;
    if (await transactionPeriodIsClosed(tx, householdId, date)) return "periodClosed" as const;
    const category = await tx.category.findFirst({ where: { id: categoryId, householdId, type, isActive: true, isSystem: false }, select: { id: true, name: true } });
    if (!category) return "category" as const;
    if (id) {
      const existing = await tx.transaction.findFirst({ where: { id, householdId, voidedAt: null, monthCloseId: null }, select: { description: true, amount: true, type: true, occurredOn: true, category: { select: { name: true } } } });
      if (!existing) return "missing" as const;
      if (await transactionPeriodIsClosed(tx, householdId, existing.occurredOn.toISOString().slice(0, 10))) return "periodClosed" as const;
      const nextData = { description, amount: new Prisma.Decimal(amount), type, occurredOn: dateOnly, notes: notes || null, categoryId };
      const result = await tx.transaction.updateMany({
        where: { id, householdId, voidedAt: null, monthCloseId: null },
        data: nextData
      });
      if (result.count) await writeAuditEvent(tx, { householdId, actorId: userId, action: AuditAction.UPDATED, module: "TRANSACTIONS", entityType: "Transaction", entityId: id, oldValue: transactionAuditSnapshot(existing), newValue: transactionAuditSnapshot({ description, amount: new Prisma.Decimal(amount), type, occurredOn: dateOnly, category }) });
      return result.count ? "saved" as const : "missing" as const;
    }
    const created = await tx.transaction.create({ data: {
      id: randomUUID(), householdId, description, amount: new Prisma.Decimal(amount), type,
      occurredOn: dateOnly, notes: notes || null, categoryId, createdById: userId
    }, select: { id: true } });
    await writeAuditEvent(tx, { householdId, actorId: userId, action: AuditAction.CREATED, module: "TRANSACTIONS", entityType: "Transaction", entityId: created.id, newValue: transactionAuditSnapshot({ description, amount: new Prisma.Decimal(amount), type, occurredOn: dateOnly, category }) });
    return "saved" as const;
  }, { maxWait: 3000, timeout: 5000 });
}

export async function voidTransaction(householdId: string, userId: string, id: string, reason: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id) || !reason.trim() || reason.trim().length > 250) return "invalid" as const;
  return prisma.$transaction(async (tx) => {
    if (!await lockHouseholdForFinancialWrite(tx, householdId)) return "missing" as const;
    const transaction = await tx.transaction.findFirst({ where: { id, householdId, voidedAt: null }, select: { description: true, amount: true, type: true, occurredOn: true, monthCloseId: true, category: { select: { name: true } } } });
    if (!transaction) return "missing" as const;
    if (transaction.monthCloseId) return "immutable" as const;
    if (await transactionPeriodIsClosed(tx, householdId, transaction.occurredOn.toISOString().slice(0, 10))) return "periodClosed" as const;
    const result = await tx.transaction.updateMany({
      where: { id, householdId, voidedAt: null, monthCloseId: null },
      data: { voidedAt: new Date(), voidedById: userId, voidReason: reason.trim() }
    });
    if (result.count !== 1) return "missing" as const;
    await writeAuditEvent(tx, { householdId, actorId: userId, action: AuditAction.VOIDED, module: "TRANSACTIONS", entityType: "Transaction", entityId: id, oldValue: transactionAuditSnapshot(transaction), newValue: { ...transactionAuditSnapshot(transaction), voided: true } });
    return "voided" as const;
  }, { maxWait: 3000, timeout: 5000 });
}
