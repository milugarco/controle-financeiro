"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { saveCategory, saveTransaction } from "@/modules/transactions/application/commands";

export type DashboardFormState = { success?: boolean; message?: string };

async function householdContext() {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  return { householdId: current.membership.householdId, userId: current.userId };
}

export async function createDashboardTransaction(_previous: DashboardFormState, formData: FormData): Promise<DashboardFormState> {
  const { householdId, userId } = await householdContext();
  const result = await saveTransaction(householdId, userId, formData);
  if (result !== "saved") {
    const messages: Record<Exclude<typeof result, "saved">, string> = {
      invalid: "Confira os campos e tente novamente.",
      category: "Escolha uma categoria ativa do mesmo tipo.",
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
  const { householdId } = await householdContext();
  const result = await saveCategory(householdId, formData);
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
