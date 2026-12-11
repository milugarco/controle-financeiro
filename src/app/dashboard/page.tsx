import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/modules/auth/presentation/sign-out-button";
import { ThemeToggle } from "@/components/theme-provider";
import { InviteForm } from "@/modules/households/presentation/setup-forms";
import { getDashboardData, normalizeDashboardMonth } from "@/modules/dashboard/application/queries";
import { DashboardQuickActions } from "@/modules/dashboard/presentation/dashboard-quick-actions";
import { MonthPicker } from "@/modules/dashboard/presentation/month-picker";
import { MonthClosePanel } from "@/modules/dashboard/presentation/month-close-panel";
import { RecentTransactions } from "@/modules/dashboard/presentation/recent-transactions";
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
      <div className="header-actions"><span className="household-name">{current.membership.household.name}</span>{current.membership.role === "OWNER" && <Link href="/history">Histórico</Link>}<ThemeToggle /><SignOutButton /></div>
    </header>
    <section className="page dashboard-page">
      {params.feedback && feedback[params.feedback] && <p className="notice-success" role="status">{feedback[params.feedback]}</p>}
      <div className="page-heading dashboard-heading">
        <div><div className="eyebrow">Visão compartilhada</div><h1>Seu mês, em resumo</h1><p className="muted">Receitas, despesas e próximos passos do núcleo.</p></div>
        <div className="dashboard-month-control"><Link className="month-step" aria-label="Mês anterior" href={`/dashboard?month=${adjacentMonth(month, -1)}`}><span aria-hidden="true">‹</span></Link><MonthPicker month={month} label={monthTitle} /><Link className="month-step" aria-label="Próximo mês" href={`/dashboard?month=${adjacentMonth(month, 1)}`}><span aria-hidden="true">›</span></Link></div>
      </div>

      <DashboardQuickActions categories={categories} today={currentCivilDate()} month={month} initialModal={params.modal === "transaction" || params.modal === "category" ? params.modal : undefined} />

      <section className="dashboard-overview card" aria-labelledby="overview-title">
        <div className="overview-heading"><div><span className="preview-kicker">RESUMO FINANCEIRO</span><h2 id="overview-title">Visão do núcleo</h2></div><span className="overview-month-chip">{monthTitle}</span></div>
        <div className="overview-balance"><span>Saldo disponível no mês</span><strong className={data.summary.isNonNegative ? "income" : "expense"}>{currency(data.summary.balance)}</strong><small><i /> Receitas menos despesas confirmadas</small></div>
        <div className="overview-metrics">
          <article><span><i className="overview-dot overview-income-dot" />Receitas confirmadas</span><strong>{currency(data.summary.income)}</strong></article>
          <article><span><i className="overview-dot overview-expense-dot" />Despesas confirmadas</span><strong>{currency(data.summary.expense)}</strong></article>
        </div>
        <section className="overview-chart" aria-labelledby="chart-title">
          <div className="chart-heading"><div><h3 id="chart-title">Fluxo do mês</h3><p className="muted">Entradas e saídas por semana</p></div><div className="chart-legend"><span><i className="legend-dot income-dot" />Receitas</span><span><i className="legend-dot expense-dot" />Despesas</span></div></div>
          <div className="weekly-chart" role="img" aria-label={`Receitas e despesas por semana em ${monthTitle}`}>
            {data.summary.weeks.map((week) => <div className="week-column" key={week.label}><div className="bar-pair"><div className="bar income-bar" style={{ height: `${week.incomePercent}%` }} title={`Receitas ${currency(week.income)}`} /><div className="bar expense-bar" style={{ height: `${week.expensePercent}%` }} title={`Despesas ${currency(week.expense)}`} /></div><span>{week.label}</span><small>{currency(week.income)}</small><small>{currency(week.expense)}</small></div>)}
          </div>
          <p className="chart-footnote">Valores em BRL. Estornos não entram nos totais.</p>
        </section>
      </section>
      <MonthClosePanel
        month={month}
        currentMonth={currentCivilDate().slice(0, 7)}
        monthLabel={monthTitle}
        balance={data.summary.balance}
        pendingCount={data.pendingOccurrences}
        closed={data.monthClose}
      />
      <RecentTransactions key={data.recent.items.map((item) => item.id).join(":")} initialItems={data.recent.items} initialCursor={data.recent.nextCursor} />
      {current.membership.role === "OWNER" && <section className="card invite-card dashboard-invite-card"><div><p className="eyebrow">Espaço compartilhado</p><h2>Compartilhe seu núcleo</h2><p className="muted">Gere um convite para a outra pessoa participar do núcleo financeiro.</p></div><InviteForm /></section>}
    </section>
    <nav className="nav-mobile" aria-label="Navegação principal">
      <Link href="/dashboard" aria-current="page"><span aria-hidden="true">⌂</span>Início</Link>
      <Link href="/transactions"><span aria-hidden="true">↗</span>Movimentações</Link>
      <Link href={`/recurrences?month=${month}`}><span aria-hidden="true">⟳</span>Programadas</Link>
      <Link href="/categories"><span aria-hidden="true">☷</span>Categorias</Link>
      {current.membership.role === "OWNER" && <Link href="/history"><span aria-hidden="true">◷</span>Histórico</Link>}
    </nav>
  </main>;
}
