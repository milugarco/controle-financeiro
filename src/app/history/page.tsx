import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { auditActionLabel, auditEntityLabel, auditFieldLabel, auditFieldValue, auditModuleLabel, auditSnapshot, listAuditEvents } from "@/modules/audit/application/queries";
import { currentCivilDate, parseCivilDate } from "@/modules/transactions/domain/financial-input";
import { SignOutButton } from "@/modules/auth/presentation/sign-out-button";
import { ThemeToggle } from "@/components/theme-provider";
import { BrandLogo } from "@/components/brand-logo";

type Search = { month?: string | string[]; from?: string | string[]; to?: string | string[]; cursor?: string | string[] };
const single = (value?: string | string[]) => typeof value === "string" ? value : undefined;
const validMonth = (value?: string) => Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));
function nextMonth(month: string, offset: number) {
  const [year, number] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, number - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}
const dateFromMonth = (month: string) => `${month}-01`;
const monthAfter = (month: string) => `${nextMonth(month, 1)}-01`;
const dateBefore = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
const dateLabel = (date: Date) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(date);
const monthLabel = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function HistoryPage({ searchParams }: { searchParams: Promise<Search> }) {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  if (current.membership.role !== "OWNER") notFound();
  const params = await searchParams;
  const monthParam = single(params.month);
  const fromParam = single(params.from);
  const toParam = single(params.to);
  const cursorParam = single(params.cursor);
  const currentMonth = currentCivilDate().slice(0, 7);
  const month = validMonth(monthParam) ? monthParam! : currentMonth;
  const validFrom = Boolean(fromParam && parseCivilDate(fromParam));
  const validTo = Boolean(toParam && parseCivilDate(toParam));
  const from = validFrom ? fromParam! : dateFromMonth(month);
  const to = validTo ? toParam! : validFrom ? from : dateBefore(monthAfter(month));
  const hasRange = Boolean(fromParam || toParam);
  const validRange = Boolean(parseCivilDate(from) && parseCivilDate(to) && (!fromParam || validFrom) && (!toParam || validTo) && from <= to);
  const toExclusiveDate = to === "9999-12-31" ? "9999-12-31" : new Date(Date.parse(`${to}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const page = validRange ? await listAuditEvents({ householdId: current.membership.householdId, from, toExclusive: toExclusiveDate, ...(cursorParam && /^[0-9a-f-]{36}$/i.test(cursorParam) ? { cursor: cursorParam } : {}) }) : { items: [], nextCursor: undefined };
  return <main className="shell"><header className="topbar"><BrandLogo href="/dashboard" /><div className="header-actions"><Link href="/dashboard">Painel</Link><ThemeToggle /><SignOutButton /></div></header>
    <section className="page"><div className="eyebrow">Acesso do dono do núcleo</div><h1>Histórico de atividades</h1><p className="muted">Acompanhe alterações, movimentações e acessos ao núcleo financeiro.</p>
      <nav className="recurrence-month-picker" aria-label="Navegação do histórico por mês"><Link className="button secondary" aria-label="Mês anterior" href={`/history?month=${nextMonth(month, -1)}`}>‹</Link><strong>{monthLabel(month)}</strong><Link className="button secondary" aria-label="Próximo mês" href={`/history?month=${nextMonth(month, 1)}`}>›</Link></nav>
      <form className="card filters audit-filters" method="get"><input type="hidden" name="month" value={month} /><label className="field">De<input type="date" name="from" defaultValue={hasRange ? (validFrom ? from : "") : ""} /></label><label className="field">Até<input type="date" name="to" defaultValue={hasRange ? (validTo ? to : "") : ""} /></label><button className="button secondary">Buscar período</button>{hasRange && <Link className="text-action" href={`/history?month=${month}`}>Limpar período</Link>}</form>
      {!validRange && <p className="form-error" role="alert">Informe um período válido: a data inicial deve ser anterior ou igual à data final.</p>}
      <div className="list audit-list">{page.items.map((event) => {
        const oldValues = auditSnapshot(event.oldValue);
        const newValues = auditSnapshot(event.newValue);
        return <article className="list-row audit-row" key={event.id}><div className="audit-heading"><div><strong>{auditActionLabel[event.action]} · {auditModuleLabel[event.module] ?? event.module}</strong><div className="muted">{event.actor.name} · {dateLabel(event.occurredAt)} · {auditEntityLabel[event.entityType] ?? event.entityType}</div></div></div>
          {(oldValues.length > 0 || newValues.length > 0) && <div className="audit-values">{oldValues.length > 0 && <div><span className="muted">Antes</span>{oldValues.map(([key, value]) => <small key={`old-${key}`}><strong>{auditFieldLabel[key] ?? key}:</strong> {auditFieldValue(key, value)}</small>)}</div>}{newValues.length > 0 && <div><span className="muted">Depois</span>{newValues.map(([key, value]) => <small key={`new-${key}`}><strong>{auditFieldLabel[key] ?? key}:</strong> {auditFieldValue(key, value)}</small>)}</div>}</div>}
        </article>;
      })}{!page.items.length && validRange && <div className="empty">Nenhuma atividade encontrada neste período.</div>}</div>
      {page.nextCursor && <div className="audit-pagination"><Link className="button secondary" href={`/history?month=${month}&from=${from}&to=${to}&cursor=${page.nextCursor}`}>Carregar atividades anteriores</Link></div>}
      <p className="chart-footnote">Senhas, tokens, endereços de rede e conteúdo de sessão não são armazenados neste histórico.</p>
    </section></main>;
}
