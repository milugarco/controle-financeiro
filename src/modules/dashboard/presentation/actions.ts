"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { saveCategory, saveTransaction } from "@/modules/transactions/application/commands";
import { closeMonth } from "@/modules/dashboard/application/month-close";
import { listRecentTransactions } from "@/modules/dashboard/application/queries";
import { currentCivilDate } from "@/modules/transactions/domain/financial-input";

export type DashboardFormState = { success?: boolean; message?: string };

async function householdContext() {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  return { householdId: current.membership.householdId, userId: current.userId };
}

export async function loadRecentTransactions(cursor: string) {
  if (typeof cursor !== "string" || !/^[0-9a-f-]{36}$/i.test(cursor)) return { items: [], nextCursor: undefined };
  const { householdId } = await householdContext();
  return listRecentTransactions(householdId, cursor);
}

export async function createDashboardTransaction(_previous: DashboardFormState, formData: FormData): Promise<DashboardFormState> {
  const { householdId, userId } = await householdContext();
  const result = await saveTransaction(householdId, userId, formData);
  if (result !== "saved") {
    const messages: Record<Exclude<typeof result, "saved">, string> = {
      invalid: "Confira os campos e tente novamente.",
      category: "Escolha uma categoria ativa do mesmo tipo.",
      periodClosed: "Este mês já foi fechado e não aceita alterações.",
      missing: "Esta movimentação não está mais disponível. Atualize a tela e tente novamente."
    };
    return { message: messages[result] };
  }
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/recurrences");
  return { success: true, message: "Movimentação adicionada." };
}

export async function createDashboardCategory(_previous: DashboardFormState, formData: FormData): Promise<DashboardFormState> {
  const { householdId, userId } = await householdContext();
  const result = await saveCategory(householdId, userId, formData);
  if (result !== "saved") {
    const messages: Record<Exclude<typeof result, "saved">, string> = {
      invalid: "Informe um nome válido para a categoria.",
      duplicate: "Já existe uma categoria com esse nome e tipo.",
      missing: "Esta categoria não está mais disponível. Atualize a tela."
    };
    return { message: messages[result] };
  }
  revalidatePath("/dashboard");
  revalidatePath("/categories");
  revalidatePath("/transactions");
  revalidatePath("/recurrences");
  return { success: true, message: "Categoria criada." };
}

export type MonthCloseFormState = { success?: boolean; message?: string };

export async function closeDashboardMonth(_previous: MonthCloseFormState, formData: FormData): Promise<MonthCloseFormState> {
  const { householdId, userId } = await householdContext();
  const month = String(formData.get("month") ?? "");
  const result = await closeMonth(householdId, userId, month, currentCivilDate().slice(0, 7));
  if (result.status === "pending") {
    return { message: `Resolva as ${result.pendingCount} ocorrência(s) pendente(s) deste mês antes de fechar.` };
  }
  if (result.status === "notPast") return { message: "Só é possível fechar meses que já terminaram." };
  if (result.status === "invalid") return { message: "Selecione um mês válido para fechar." };
  if (result.status === "missing") return { message: "Não foi possível localizar este espaço financeiro." };
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/recurrences");
  if (result.status === "already") return { success: true, message: "Este mês já estava fechado." };
  if (result.carryoverType === "INCOME") return { success: true, message: `Mês fechado. ${result.carryoverAmount} foi levado como receita para ${result.nextMonth}.` };
  if (result.carryoverType === "EXPENSE") return { success: true, message: `Mês fechado. O saldo negativo de ${result.carryoverAmount} foi levado como despesa para ${result.nextMonth}.` };
  return { success: true, message: "Mês fechado sem saldo a transportar." };
}
