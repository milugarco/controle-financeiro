import { ThemeToggle } from "@/components/theme-provider";
import { BrandLogo } from "@/components/brand-logo";
import { notFound, redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { getTransaction, listCategories } from "@/modules/transactions/application/queries";
import { TransactionForm } from "@/app/transactions/transaction-form";

export default async function EditTransactionPage({ params }: { params: Promise<{ id: string }> }) {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  const { id } = await params;
  const [item, categories] = await Promise.all([getTransaction(current.membership.householdId, id), listCategories(current.membership.householdId)]);
  if (!item) notFound();
  return <main className="shell"><header className="topbar"><BrandLogo href="/dashboard" /><ThemeToggle /></header><section className="page"><div className="eyebrow">Editar registro</div><h1>Editar lançamento</h1><TransactionForm categories={categories} item={item} /></section></main>;
}
