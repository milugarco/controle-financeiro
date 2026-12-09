"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { changeRecurrenceStatus, confirmOccurrence, createRecurrence, generateUpcoming, skipOccurrence } from "@/modules/recurrences/application/service";

async function householdContext() {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  return { householdId: current.membership.householdId, userId: current.userId };
}

function refresh() {
  revalidatePath("/recurrences");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
}

export async function createRecurrenceAction(formData: FormData) {
  const { householdId } = await householdContext();
  const result = await createRecurrence(householdId, formData);
  refresh();
  redirect(`/recurrences?result=${result}`);
}

export async function generateUpcomingAction() {
  const { householdId } = await householdContext();
  const count = await generateUpcoming(householdId);
  refresh();
  redirect(`/recurrences?result=generated&count=${count}`);
}

export async function confirmOccurrenceAction(formData: FormData) {
  const { householdId, userId } = await householdContext();
  const result = await confirmOccurrence(householdId, userId, String(formData.get("id") ?? ""), String(formData.get("amount") ?? ""));
  refresh();
  redirect(`/recurrences?result=${result}`);
}

export async function skipOccurrenceAction(formData: FormData) {
  const { householdId } = await householdContext();
  const result = await skipOccurrence(householdId, String(formData.get("id") ?? ""));
  refresh();
  redirect(`/recurrences?result=${result ? "skipped" : "closed"}`);
}

export async function recurrenceStatusAction(formData: FormData) {
  const { householdId } = await householdContext();
  const action = formData.get("action");
  if (action !== "pause" && action !== "resume" && action !== "end") redirect("/recurrences?result=invalid");
  const result = await changeRecurrenceStatus(householdId, String(formData.get("id") ?? ""), action);
  refresh();
  redirect(`/recurrences?result=${result ? action === "end" ? "ended" : action + "d" : "closed"}`);
}
