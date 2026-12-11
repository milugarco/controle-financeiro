import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { listCategories, listTransactions } from "@/modules/transactions/application/queries";
import { voidTransactionAction } from "@/modules/transactions/presentation/actions";
import { SignOutButton } from "@/modules/auth/presentation/sign-out-button";
import { ThemeToggle } from "@/components/theme-provider";
import { BrandLogo } from "@/components/brand-logo";
import { parseCivilDate } from "@/modules/transactions/domain/financial-input";

type Search = { q?: string; type?: string; category?: string; from?: string; to?: string; voided?: string; cursor?: string; result?: string };
const money = (value: string) => {
  const [whole, cents] = value.split(".");
  return `R$ ${new Intl.NumberFormat("pt-BR").format(Number(whole))},${cents}`;
};

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const type = params.type === "INCOME" || params.type === "EXPENSE" ? params.type : undefined;
  const from = params.from && parseCivilDate(params.from) ? new Date(`${params.from}T00:00:00.000Z`) : undefined;
  const to = params.to && parseCivilDate(params.to) ? new Date(`${params.to}T23:59:59.999Z`) : undefined;
  const categoryId = params.category && /^[0-9a-f-]{36}$/i.test(params.category) ? params.category : undefined;
  const cursor = params.cursor && /^[0-9a-f-]{36}$/i.test(params.cursor) ? params.cursor : undefined;
  const householdId = current.membership.householdId;
  const [categories, page] = await Promise.all([
    listCategories(householdId),
    listTransactions({ householdId, query, type, categoryId, from, to, includeVoided: params.voided === "true", cursor })
  ]);
  const resultText: Record<string, string> = { saved: "Movimentação salva.", voided: "Movimentação estornada e mantida no histórico.", invalid: "Confira os dados informados.", category: "Selecione uma categoria ativa do mesmo tipo.", missing: "A movimentação não está mais disponível.", periodClosed: "Este mês já foi fechado e não aceita alterações.", immutable: "O lançamento do fechamento não pode ser alterado ou estornado." };
  const next = new URLSearchParams();
  if (query) next.set("q", query); if (type) next.set("type", type); if (categoryId) next.set("category", categoryId);
  if (params.from) next.set("from", params.from); if (params.to) next.set("to", params.to);
  if (params.voided === "true") next.set("voided", "true");
  if (page.nextCursor) next.set("cursor", page.nextCursor);
  return <main className="shell"><header className="topbar"><BrandLogo href="/dashboard" /><div className="header-actions"><Link href="/categories">Categorias</Link>{current.membership.role === "OWNER" && <Link href="/history">Histórico</Link>}<ThemeToggle /><SignOutButton /></div></header>
    <section className="page"><div className="page-heading"><div><div className="eyebrow">Histórico financeiro</div><h1>Movimentações</h1><p className="muted">Lançamentos recentes do espaço compartilhado.</p></div><Link className="button" href="/dashboard?modal=transaction">Novo lançamento</Link></div>
      {params.result && resultText[params.result] && <p className={params.result === "saved" || params.result === "voided" ? "notice-success" : "form-error"}>{resultText[params.result]}</p>}
      <form className="card filters" method="get"><label className="field">Busca<input name="q" maxLength={80} defaultValue={query} placeholder="Descrição" /></label><label className="field">Tipo<select name="type" defaultValue={type ?? ""}><option value="">Todos</option><option value="INCOME">Receita</option><option value="EXPENSE">Despesa</option></select></label><label className="field">Categoria<select name="category" defaultValue={categoryId ?? ""}><option value="">Todas</option>{categories.filter((c) => c.isActive).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="field">De<input type="date" name="from" defaultValue={from ? params.from : ""} /></label><label className="field">Até<input type="date" name="to" defaultValue={to ? params.to : ""} /></label><label className="check-field"><input type="checkbox" name="voided" value="true" defaultChecked={params.voided === "true"} /> Incluir estornadas</label><button className="button secondary">Filtrar</button></form>
      <div className="list">{page.items.map((item) => <article className={`list-row ${item.voidedAt ? "voided" : ""}`} key={item.id}><div><strong>{item.description}</strong>{item.monthCloseId && <span className="system-entry-badge">Fechamento do sistema</span>}<div className="muted">{item.date} · {item.category.name}{item.voidedAt ? ` · Estornada: ${item.voidReason}` : ""}</div></div><div className="row-actions"><strong className={item.type === "INCOME" ? "income" : "expense"}>{item.type === "INCOME" ? "+" : "-"}{money(item.amount)}</strong>{!item.voidedAt && !item.monthCloseId && <><Link className="button secondary" href={`/transactions/${item.id}/edit`}>Editar</Link><details><summary className="button secondary">Estornar</summary><form className="void-form" action={voidTransactionAction}><input type="hidden" name="id" value={item.id} /><label className="field">Motivo<input required maxLength={250} name="reason" /></label><button className="button">Confirmar estorno</button></form></details></>}</div></article>)}{!page.items.length && <div className="empty">Nenhuma movimentação encontrada.</div>}</div>
      {page.nextCursor && <div className="pagination"><Link className="button secondary" href={`/transactions?${next.toString()}`}>Próxima página</Link></div>}
    </section></main>;
}
