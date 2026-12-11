"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { saveCategory, saveTransaction, setCategoryActive, voidTransaction } from "@/modules/transactions/application/commands";

async function householdContext() {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  return { householdId: current.membership.householdId, userId: current.userId };
}

export async function categoryAction(formData: FormData) {
  const { householdId, userId } = await householdContext();
  const result = await saveCategory(householdId, userId, formData);
  revalidatePath("/categories");
  redirect(`/categories?result=${result}`);
}

export async function categoryActiveAction(formData: FormData) {
  const { householdId, userId } = await householdContext();
  const id = String(formData.get("id") ?? ""); const active = formData.get("active") === "true";
  const result = await setCategoryActive(householdId, userId, id, active);
  revalidatePath("/categories");
  redirect(`/categories?result=${result ? "saved" : "missing"}`);
}

export async function transactionAction(formData: FormData) {
  const { householdId, userId } = await householdContext();
  const result = await saveTransaction(householdId, userId, formData);
  revalidatePath("/transactions"); revalidatePath("/dashboard");
  redirect(`/transactions?result=${result}`);
}

export async function voidTransactionAction(formData: FormData) {
  const { householdId, userId } = await householdContext();
  const result = await voidTransaction(householdId, userId, String(formData.get("id") ?? ""), String(formData.get("reason") ?? ""));
  revalidatePath("/transactions"); revalidatePath("/dashboard");
  redirect(`/transactions?result=${result}`);
}
