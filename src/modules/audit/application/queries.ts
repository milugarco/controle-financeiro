import "server-only";
import { AuditAction, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export function saoPauloDayStart(value: string) {
  return new Date(`${value}T00:00:00-03:00`);
}

export async function listAuditEvents(input: {
  householdId: string;
  from: string;
  toExclusive: string;
  cursor?: string;
}) {
  const rows = await prisma.auditLog.findMany({
    where: { householdId: input.householdId, occurredAt: { gte: saoPauloDayStart(input.from), lt: saoPauloDayStart(input.toExclusive) } },
    orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
    take: 101,
    ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    select: { id: true, action: true, module: true, entityType: true, occurredAt: true, oldValue: true, newValue: true, actor: { select: { name: true } } }
  });
  const hasMore = rows.length > 100;
  const page = rows.slice(0, 100);
  return { items: page, nextCursor: hasMore ? page.at(-1)?.id : undefined };
}

export const auditActionLabel: Record<AuditAction, string> = {
  CREATED: "Criou", UPDATED: "Editou", DEACTIVATED: "Desativou", ACTIVATED: "Ativou", VOIDED: "Estornou",
  CONFIRMED: "Confirmou ocorrência", SKIPPED: "Ignorou ocorrência", PAUSED: "Pausou programação",
  RESUMED: "Retomou programação", ENDED: "Encerrou programação", CLOSED: "Fechou o mês"
};

export const auditModuleLabel: Record<string, string> = {
  TRANSACTIONS: "Movimentações", CATEGORIES: "Categorias", RECURRENCES: "Programações",
  MONTH_CLOSE: "Fechamento mensal"
};

export const auditEntityLabel: Record<string, string> = {
  Transaction: "Movimentação", Category: "Categoria", Recurrence: "Programação",
  RecurrenceOccurrence: "Ocorrência programada", MonthClose: "Fechamento mensal", Session: "Sessão"
};

export function auditSnapshot(value: Prisma.JsonValue | null) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [] as Array<[string, string]>;
  const entries = Object.entries(value).filter(([key, item]) => key !== "carryoverTransactionId" && item !== null && typeof item !== "object");
  return entries.slice(0, 8).map(([key, item]) => [key, String(item)] as [string, string]);
}

export const auditFieldLabel: Record<string, string> = {
  description: "Descrição", amount: "Valor", type: "Tipo", occurredOn: "Data", category: "Categoria",
  name: "Nome", isActive: "Ativa", status: "Status", startsOn: "Início", endsOn: "Término",
  frequency: "Frequência", intervalDays: "Intervalo (dias)", closingBalance: "Saldo final", month: "Mês",
  nextMonth: "Mês seguinte", carryoverType: "Tipo do saldo transportado", carryoverAmount: "Saldo transportado",
  result: "Resultado", voided: "Estornada"
};

export function auditFieldValue(key: string, value: string) {
  if (key === "type" || key === "carryoverType") return value === "INCOME" ? "Receita" : value === "EXPENSE" ? "Despesa" : value;
  if (key === "isActive" || key === "voided") return value === "true" ? "Sim" : value === "false" ? "Não" : value;
  if (key === "frequency") return ({ DAILY: "Diária", WEEKLY: "Semanal", MONTHLY: "Mensal", CUSTOM: "Personalizada" } as Record<string, string>)[value] ?? value;
  if (key === "status") return ({ PENDING: "Pendente", CONFIRMED: "Confirmada", SKIPPED: "Ignorada", ACTIVE: "Ativa", PAUSED: "Pausada", ENDED: "Encerrada" } as Record<string, string>)[value] ?? value;
  if (key === "amount" || key === "closingBalance" || key === "carryoverAmount") {
    const number = Number(value);
    return Number.isFinite(number) ? new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(number) : value;
  }
  return value;
}
