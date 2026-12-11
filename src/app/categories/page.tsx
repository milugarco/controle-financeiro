import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { listCategories } from "@/modules/transactions/application/queries";
import { categoryAction, categoryActiveAction } from "@/modules/transactions/presentation/actions";
import { SignOutButton } from "@/modules/auth/presentation/sign-out-button";
import { ThemeToggle } from "@/components/theme-provider";
import { BrandLogo } from "@/components/brand-logo";

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  const [categories, params] = await Promise.all([listCategories(current.membership.householdId), searchParams]);
  const messages: Record<string, string> = { saved: "Categoria salva.", duplicate: "Já existe uma categoria com esse nome e tipo.", invalid: "Confira o nome da categoria.", missing: "A categoria não está mais disponível." };
  return <main className="shell"><header className="topbar"><BrandLogo href="/dashboard" /><div className="header-actions"><Link href="/transactions">Movimentações</Link>{current.membership.role === "OWNER" && <Link href="/history">Histórico</Link>}<ThemeToggle /><SignOutButton /></div></header>
    <section className="page"><div className="eyebrow">Organização</div><h1>Categorias</h1><p className="muted">Categorias pertencem ao espaço compartilhado. Ao desativar, os lançamentos antigos continuam preservados.</p>
      {params.result && messages[params.result] && <p className={params.result === "saved" ? "notice-success" : "form-error"}>{messages[params.result]}</p>}
      <div className="card category-create-card"><div><h2>Adicionar categoria</h2><p className="muted">Crie categorias sem sair do painel principal.</p></div><Link className="button" href="/dashboard?modal=category">Nova categoria</Link></div>
      <h2 className="section-title">Categorias cadastradas</h2><div className="list">{categories.map((category) => <article className="list-row" key={category.id}><div><strong>{category.name}</strong><div className="muted">{category.type === "INCOME" ? "Receita" : "Despesa"} · {category.isActive ? "Ativa" : "Inativa"}</div></div><div className="row-actions"><form action={categoryAction}><input type="hidden" name="id" value={category.id} /><input type="hidden" name="type" value={category.type} /><input className="inline-input" name="name" aria-label={`Nome da categoria ${category.name}`} required maxLength={60} defaultValue={category.name} /><button className="button secondary">Renomear</button></form><form action={categoryActiveAction}><input type="hidden" name="id" value={category.id} /><input type="hidden" name="active" value={String(!category.isActive)} /><button className="button secondary">{category.isActive ? "Desativar" : "Ativar"}</button></form></div></article>)}{!categories.length && <div className="empty">Nenhuma categoria cadastrada.</div>}</div>
    </section></main>;
}
