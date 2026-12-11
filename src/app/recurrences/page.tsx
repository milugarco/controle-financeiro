import Link from "next/link";
import { redirect } from "next/navigation";
import { ThemeToggle } from "@/components/theme-provider";
import { BrandLogo } from "@/components/brand-logo";
import { SignOutButton } from "@/modules/auth/presentation/sign-out-button";
import { normalizeDashboardMonth } from "@/modules/dashboard/application/queries";
import { requireMembership } from "@/modules/households/application/require-membership";
import { listRecurrenceData } from "@/modules/recurrences/application/service";
import { CreateRecurrenceModal, EditRecurrenceModal } from "@/modules/recurrences/presentation/create-recurrence-modal";
import { confirmOccurrenceAction, generateUpcomingAction, recurrenceStatusAction, skipOccurrenceAction } from "@/modules/recurrences/presentation/actions";
import { currentCivilDate } from "@/modules/transactions/domain/financial-input";
import { listCategories } from "@/modules/transactions/application/queries";

type Search = { month?: string; result?: string; count?: string };

const money = (value: string) => {
  const [whole, cents] = value.split(".");
  return `R$ ${new Intl.NumberFormat("pt-BR").format(Number(whole))},${cents}`;
};

const frequencyName: Record<string, string> = {
  DAILY: "Diária",
  WEEKLY: "Semanal",
  MONTHLY: "Mensal",
  CUSTOM: "Personalizada"
};

const statusName: Record<string, string> = {
  ACTIVE: "Ativa",
  PAUSED: "Pausada",
  ENDED: "Encerrada",
  PENDING: "A confirmar",
  CONFIRMED: "Confirmada",
  SKIPPED: "Ignorada"
};

const resultName: Record<string, string> = {
  updated: "Programação atualizada. As previsões futuras foram recalculadas.",
  saved: "Programação criada. As próximas ocorrências foram preparadas.",
  generated: "Previsões atualizadas.",
  confirmed: "Ocorrência confirmada e adicionada às movimentações.",
  already: "Esta ocorrência já foi confirmada.",
  skipped: "Ocorrência ignorada; o histórico foi preservado.",
  pause: "Programação pausada.",
  paused: "Programação pausada.",
  resume: "Programação retomada.",
  resumed: "Programação retomada.",
  ended: "Programação encerrada.",
  category: "A categoria está inativa ou não corresponde ao tipo.",
  past: "A data inicial precisa ser hoje ou uma data futura.",
  invalid: "Confira os dados informados.",
  missing: "O registro não está disponível neste espaço.",
  periodClosed: "O mês desta ocorrência já foi fechado.",
  closed: "Esta ocorrência já foi tratada ou a programação foi alterada."
};

function adjacentMonth(month: string, offset: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatCivilDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString("pt-BR", {
    day: "2-digit", month: "short", timeZone: "UTC"
  }).replace(" de ", " ");
}

export default async function RecurrencesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");

  const params = await searchParams;
  const month = normalizeDashboardMonth(params.month);
  const householdId = current.membership.householdId;
  const [categories, data] = await Promise.all([
    listCategories(householdId),
    listRecurrenceData(householdId, month)
  ]);
  const activeCategories = categories.filter((category) => category.isActive);
  const currentMonth = currentCivilDate().slice(0, 7);
  const monthTitle = new Date(`${month}-01T00:00:00.000Z`).toLocaleDateString("pt-BR", {
    month: "long", year: "numeric", timeZone: "UTC"
  });
  const resultText = params.result === "generated"
    ? `Previsões atualizadas. ${params.count ?? "0"} novas ocorrências preparadas.`
    : params.result ? resultName[params.result] : undefined;
  const successResult = ["saved", "updated", "generated", "confirmed", "skipped", "pause", "paused", "resume", "resumed", "ended"].includes(params.result ?? "");

  return <main className="shell">
    <header className="topbar">
      <BrandLogo href="/dashboard" />
      <div className="header-actions"><Link href="/transactions">Movimentações</Link><Link href="/categories">Categorias</Link>{current.membership.role === "OWNER" && <Link href="/history">Histórico</Link>}<ThemeToggle /><SignOutButton /></div>
    </header>

    <section className="page recurrence-page">
      <div className="page-heading recurrence-heading">
        <div>
          <div className="eyebrow">Organização do mês</div>
          <h1>Programações</h1>
          <p className="muted">Acompanhe as contas previstas e confirme cada ocorrência quando souber o valor real.</p>
        </div>
        <form action={generateUpcomingAction}>
          <input type="hidden" name="month" value={month} />
          <button className="button secondary" type="submit">Atualizar previsões</button>
        </form>
      </div>

      {resultText && <p className={successResult ? "notice-success" : "form-error"} role={successResult ? "status" : "alert"}>{resultText}</p>}

      <nav className="recurrence-month-picker" aria-label="Selecionar mês das ocorrências">
        <Link className="button secondary" aria-label="Mês anterior" href={`/recurrences?month=${adjacentMonth(month, -1)}`}>‹</Link>
        <strong>{monthTitle}</strong>
        <Link className="button secondary" aria-label="Próximo mês" href={`/recurrences?month=${adjacentMonth(month, 1)}`}>›</Link>
        {month !== currentMonth && <Link className="current-month-link" href="/recurrences">Voltar para este mês</Link>}
      </nav>

      <section className="recurrence-section" aria-labelledby="occurrences-title">
        <div className="section-heading recurrence-section-heading">
          <div><p className="eyebrow">Agenda</p><h2 className="section-title" id="occurrences-title">Ocorrências de {monthTitle}</h2></div>
          <span className="count-badge">{data.occurrences.length} {data.occurrences.length === 1 ? "ocorrência" : "ocorrências"}</span>
        </div>
        {data.occurrences.length ? <div className="occurrence-list">
          {data.occurrences.map((occurrence) => <article className="occurrence-card" key={occurrence.id}>
            <div className="occurrence-main">
              <div className="occurrence-title-row">
                <strong>{occurrence.recurrence.description}</strong>
                <span className={`status-badge status-${occurrence.status.toLowerCase()}`}>{statusName[occurrence.status]}</span>
              </div>
              <p className="occurrence-meta">{formatCivilDate(occurrence.scheduledDate)} <span aria-hidden="true">·</span> {occurrence.recurrence.category.name}</p>
              <p className="occurrence-amount">{occurrence.confirmedAmount ? `Confirmado: ${money(occurrence.confirmedAmount)}` : `Valor previsto: ${money(occurrence.suggestedAmount)}`}</p>
            </div>
            {occurrence.status === "PENDING" && <div className="occurrence-actions">
              <form action={confirmOccurrenceAction} className="confirm-occurrence-form">
                <input type="hidden" name="id" value={occurrence.id} />
                <label className="field compact-field">Valor real <span>(opcional)</span><input name="amount" inputMode="decimal" placeholder={money(occurrence.suggestedAmount)} aria-label={`Valor real para ${occurrence.recurrence.description}; em branco usa o previsto`} /></label>
                <button className="button" type="submit">Confirmar</button>
              </form>
              <form action={skipOccurrenceAction}>
                <input type="hidden" name="id" value={occurrence.id} />
                <button className="button secondary" type="submit">Ignorar</button>
              </form>
            </div>}
          </article>)}
        </div> : <div className="empty recurrence-empty"><strong>Nenhuma ocorrência neste mês</strong><span>As previsões aparecem aqui quando uma programação tiver datas em {monthTitle}.</span></div>}
      </section>

      <section className="recurrence-section" aria-labelledby="schedules-title">
        <div className="section-heading recurrence-section-heading">
          <div><p className="eyebrow">Regras recorrentes</p><h2 className="section-title" id="schedules-title">Suas programações</h2></div>
          <span className="count-badge">{data.recurrences.length}</span>
        </div>
        <div className="schedule-list">
          {data.recurrences.map((recurrence) => <article className="schedule-card" key={recurrence.id}>
            <div className="schedule-main">
              <div className="occurrence-title-row"><strong>{recurrence.description}</strong><span className={`status-badge status-${recurrence.status.toLowerCase()}`}>{statusName[recurrence.status]}</span></div>
              <p className="occurrence-meta">{frequencyName[recurrence.frequency]}{recurrence.frequency === "CUSTOM" ? ` · a cada ${recurrence.intervalDays} dias` : ""} <span aria-hidden="true">·</span> {recurrence.category.name}</p>
              <p className="occurrence-amount">{money(recurrence.defaultAmount)} por ocorrência <span>·</span> Próxima: {formatCivilDate(recurrence.nextDueDate)}{recurrence.endsOn ? ` · Até ${formatCivilDate(recurrence.endsOn)}` : ""}</p>
            </div>
            {recurrence.status !== "ENDED" && <div className="schedule-actions">
              <EditRecurrenceModal recurrence={recurrence} categories={categories} month={month} />
              <form action={recurrenceStatusAction}><input type="hidden" name="id" value={recurrence.id} /><input type="hidden" name="action" value={recurrence.status === "ACTIVE" ? "pause" : "resume"} /><button className="button secondary" type="submit">{recurrence.status === "ACTIVE" ? "Pausar" : "Retomar"}</button></form>
              <form action={recurrenceStatusAction}><input type="hidden" name="id" value={recurrence.id} /><input type="hidden" name="action" value="end" /><button className="text-action" type="submit">Encerrar</button></form>
            </div>}
          </article>)}
          {!data.recurrences.length && <div className="empty">Nenhuma programação cadastrada ainda.</div>}
        </div>
      </section>

      <CreateRecurrenceModal categories={activeCategories} month={month} today={currentCivilDate()} />
    </section>
  </main>;
}
