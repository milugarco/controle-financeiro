import "server-only";
import { randomUUID } from "node:crypto";
import { AuditAction, Prisma } from "@/generated/prisma/client";

type AuditInput = {
  householdId: string;
  actorId: string;
  action: AuditAction;
  module: "TRANSACTIONS" | "CATEGORIES" | "RECURRENCES" | "MONTH_CLOSE";
  entityType: string;
  entityId?: string | null;
  oldValue?: Prisma.InputJsonValue | null;
  newValue?: Prisma.InputJsonValue | null;
};

export function writeAuditEvent(tx: Prisma.TransactionClient, event: AuditInput) {
  const { oldValue, newValue, ...base } = event;
  return tx.auditLog.create({ data: {
    id: randomUUID(), ...base,
    ...(oldValue !== null && oldValue !== undefined ? { oldValue } : {}),
    ...(newValue !== null && newValue !== undefined ? { newValue } : {})
  } });
}

export function transactionAuditSnapshot(value: {
  description: string;
  amount: Prisma.Decimal;
  type: "INCOME" | "EXPENSE";
  occurredOn: Date;
  category: { name: string };
}) {
  return {
    description: value.description,
    amount: value.amount.toFixed(2),
    type: value.type,
    occurredOn: value.occurredOn.toISOString().slice(0, 10),
    category: value.category.name
  } satisfies Prisma.InputJsonObject;
}
