import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/modules/auth/presentation/sign-out-button";
import { InviteForm } from "@/modules/households/presentation/setup-forms";
import { getDashboardData, normalizeDashboardMonth } from "@/modules/dashboard/application/queries";
import { DashboardQuickActions } from "@/modules/dashboard/presentation/dashboard-quick-actions";
import { requireMembership } from "@/modules/households/application/require-membership";
import { listCategories } from "@/modules/transactions/application/queries";
import { currentCivilDate } from "@/modules/transactions/domain/financial-input";

type Search = { month?: string; feedback?: string; modal?: string };

function currency(value: string) {
  const negative = value.startsWith("-");
  const [integer, fraction] = (negative ? value.slice(1) : value).split(".");
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}R$ ${grouped},${fraction}`;
}

function adjacentMonth(month: string, offset: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, monthNumber - 1 + offset, 1);
  return `${String(date.getUTCFullYear()).padStart(4, "0")}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Search> }) {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  const params = await searchParams;
  const month = normalizeDashboardMonth(params.month);
  const [data, categories] = await Promise.all([
    getDashboardData(current.membership.householdId, month),
    listCategories(current.membership.householdId)
  ]);
  const feedback: Record<string, string> = {
    transaction_saved: "Movimentação adicionada.",
    category_saved: "Categoria criada. Você já pode usá-la nos lançamentos."
  };
  const monthTitle = new Date(`${month}-01T00:00:00.000Z`).toLocaleDateString("pt-BR", {
    month: "long", year: "numeric", timeZone: "UTC"
  });

  return <main className="shell">
    <header className="topbar dashboard-topbar">
      <Link className="brand" href="/dashboard">Finanças<span>a dois</span></Link>
      <div className="header-actions"><span className="household-name">{current.membership.household.name}</span><SignOutButton /></div>
    </header>
    <section className="page dashboard-page">
      {params.feedback && feedback[params.feedback] && <p className="notice-success" role="status">{feedback[params.feedback]}</p>}
      <div className="page-heading dashboard-heading">
        <div><div className="eyebrow">Visão compartilhada</div><h1>Seu mês, em resumo</h1><p className="muted">Receitas, despesas e próximos passos do núcleo.</p></div>
        <div className="month-nav"><Link className="button secondary" aria-label="Mês anterior" href={`/dashboard?month=${adjacentMonth(month, -1)}`}>Anterior</Link><strong>{monthTitle}</strong><Link className="button secondary" aria-label="Próximo mês" href={`/dashboard?month=${adjacentMonth(month, 1)}`}>Próximo</Link></div>
      </div>
      <form className="month-filter" method="get"><label htmlFor="month">Consultar outro mês</label><input id="month" type="month" name="month" defaultValue={month} /><button className="button secondary">Aplicar</button></form>

      <DashboardQuickActions categories={categories} today={currentCivilDate()} initialModal={params.modal === "transaction" || params.modal === "category" ? params.modal : undefined} />

      <div className="grid dashboard-metrics">
        <article className="card metric-card"><div className="metric-label">Receitas confirmadas</div><div className="metric-value income">{currency(data.summary.income)}</div><p className="muted">No período selecionado</p></article>
        <article className="card metric-card"><div className="metric-label">Despesas confirmadas</div><div className="metric-value expense">{currency(data.summary.expense)}</div><p className="muted">No período selecionado</p></article>
        <article className="card metric-card"><div className="metric-label">Resultado do mês</div><div className={`metric-value ${data.summary.isNonNegative ? "income" : "expense"}`}>{currency(data.summary.balance)}</div><p className="muted">Receitas menos despesas</p></article>
      </div>
      <section className="card chart-card" aria-labelledby="chart-title">
        <div className="chart-heading"><div><h2 id="chart-title">Entradas e saídas</h2><p className="muted">Totais por semana dentro do mês</p></div><div className="chart-legend"><span><i className="legend-dot income-dot" />Receitas</span><span><i className="legend-dot expense-dot" />Despesas</span></div></div>
        <div className="weekly-chart" role="img" aria-label={`Receitas e despesas por semana em ${monthTitle}`}>
          {data.summary.weeks.map((week) => <div className="week-column" key={week.label}><div className="bar-pair"><div className="bar income-bar" style={{ height: `${week.incomePercent}%` }} title={`Receitas ${currency(week.income)}`} /><div className="bar expense-bar" style={{ height: `${week.expensePercent}%` }} title={`Despesas ${currency(week.expense)}`} /></div><span>{week.label}</span><small>{currency(week.income)}</small><small>{currency(week.expense)}</small></div>)}
        </div>
        <p className="chart-footnote">Valores em BRL. Estornos não entram nos totais.</p>
      </section>

      {current.membership.role === "OWNER" && <section className="card invite-card"><div><h2>Compartilhe este espaço</h2><p className="muted">Gere um convite para a outra pessoa participar do núcleo financeiro.</p></div><InviteForm /></section>}

      <section className="recent-section"><div className="section-heading"><div><p className="eyebrow">Atividade</p><h2 className="section-title">Movimentações recentes</h2></div><Link href="/transactions">Ver histórico</Link></div>
        <div className="list">{data.recent.map((item) => <article className="list-row" key={item.id}><div><strong>{item.description}</strong><div className="muted">{item.date} · {item.category.name}</div></div><strong className={item.type === "INCOME" ? "income" : "expense"}>{item.type === "INCOME" ? "+" : "-"}{currency(item.amount)}</strong></article>)}{!data.recent.length && <div className="empty">Ainda não há movimentações confirmadas neste mês.</div>}</div>
      </section>
    </section>
    <nav className="nav-mobile" aria-label="Navegação principal">
      <Link href="/dashboard" aria-current="page"><span aria-hidden="true">⌂</span>Início</Link>
      <Link href="/transactions"><span aria-hidden="true">↗</span>Movimentações</Link>
      <Link href="/recurrences"><span aria-hidden="true">⟳</span>Programadas</Link>
      <Link href="/categories"><span aria-hidden="true">☷</span>Categorias</Link>
    </nav>
  </main>;
}
