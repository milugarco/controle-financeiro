import Link from "next/link";
import { redirect } from "next/navigation";
import { requireMembership } from "@/modules/households/application/require-membership";
import { listCategories } from "@/modules/transactions/application/queries";
import { currentCivilDate } from "@/modules/transactions/domain/financial-input";
import { listRecurrenceData } from "@/modules/recurrences/application/service";
import { confirmOccurrenceAction, createRecurrenceAction, generateUpcomingAction, recurrenceStatusAction, skipOccurrenceAction } from "@/modules/recurrences/presentation/actions";
import { SignOutButton } from "@/modules/auth/presentation/sign-out-button";

type Search = { result?: string; count?: string };
const money = (value: string) => {
  const [whole, cents] = value.split(".");
  return `R$ ${new Intl.NumberFormat("pt-BR").format(Number(whole))},${cents}`;
};
const frequencyName: Record<string, string> = { DAILY: "Diária", WEEKLY: "Semanal", MONTHLY: "Mensal", CUSTOM: "Intervalo personalizado" };
const statusName: Record<string, string> = { ACTIVE: "Ativa", PAUSED: "Pausada", ENDED: "Encerrada", PENDING: "Pendente", CONFIRMED: "Confirmada", SKIPPED: "Ignorada" };
const resultName: Record<string, string> = {
  saved: "Programação criada e próximas ocorrências geradas.", generated: "Previsões atualizadas.", confirmed: "Ocorrência confirmada e adicionada às movimentações.", already: "Esta ocorrência já foi confirmada.", skipped: "Ocorrência ignorada; o histórico foi preservado.", pause: "Programação pausada.", paused: "Programação pausada.", resume: "Programação retomada.", resumed: "Programação retomada.", ended: "Programação encerrada.", category: "A categoria está inativa ou não corresponde ao tipo.", past: "A data inicial precisa ser hoje ou uma data futura.", invalid: "Confira os dados informados.", missing: "O registro não está disponível neste espaço.", closed: "Esta ocorrência já foi tratada ou a programação foi alterada.",
};

export default async function RecurrencesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (!current.membership) redirect("/setup");
  const householdId = current.membership.householdId;
  const [categories, data, params] = await Promise.all([listCategories(householdId), listRecurrenceData(householdId), searchParams]);
  const activeCategories = categories.filter((category) => category.isActive);
  const resultText = params.result === "generated" ? `${resultName.generated} ${params.count ?? "0"} ocorrências criadas.` : (params.result ? resultName[params.result] : undefined);
  return <main className="shell">
    <header className="topbar"><Link className="brand" href="/dashboard">Finanças<span>a dois</span></Link><div className="header-actions"><Link href="/transactions">Movimentações</Link><Link href="/categories">Categorias</Link><SignOutButton /></div></header>
    <section className="page">
      <div className="page-heading"><div><div className="eyebrow">Planejamento</div><h1>Programações</h1><p className="muted">Previsões não entram nas movimentações até serem confirmadas.</p></div><form action={generateUpcomingAction}><button className="button secondary">Atualizar previsões</button></form></div>
      {resultText && <p className={params.result === "saved" || params.result === "confirmed" || params.result === "generated" || params.result === "skipped" ? "notice-success" : "form-error"}>{resultText}</p>}
      <div className="card"><h2>Nova programação</h2>{activeCategories.length ? <form action={createRecurrenceAction} className="recurrence-form">
        <label className="field">Descrição<input name="description" required maxLength={120} /></label>
        <label className="field">Tipo<select name="type"><option value="EXPENSE">Despesa</option><option value="INCOME">Receita</option></select></label>
        <label className="field">Valor sugerido<input name="amount" inputMode="decimal" placeholder="0,00" required /></label>
        <label className="field">Categoria<select name="categoryId" required defaultValue=""><option value="" disabled>Selecione</option>{activeCategories.map((category) => <option key={category.id} value={category.id}>{category.name} - {category.type === "INCOME" ? "Receita" : "Despesa"}</option>)}</select></label>
        <label className="field">Frequência<select name="frequency"><option value="MONTHLY">Mensal</option><option value="WEEKLY">Semanal</option><option value="DAILY">Diária</option><option value="CUSTOM">Intervalo personalizado</option></select></label>
        <label className="field">Intervalo em dias (somente personalizado)<input type="number" name="intervalDays" min={1} max={365} /></label>
        <label className="field">Começa em<input type="date" name="startsOn" required defaultValue={currentCivilDate()} /></label>
        <label className="field">Termina em (opcional)<input type="date" name="endsOn" /></label>
        <button className="button">Criar programação</button>
      </form> : <div className="empty">Cadastre uma categoria ativa antes de criar uma programação. <Link href="/categories">Ir para categorias</Link></div>}</div>

      <h2 className="section-title">Programações cadastradas</h2>
      <div className="list">{data.recurrences.map((recurrence) => <article className="list-row recurrence-row" key={recurrence.id}><div><strong>{recurrence.description}</strong><div className="muted">{frequencyName[recurrence.frequency]}{recurrence.frequency === "CUSTOM" ? ` - a cada ${recurrence.intervalDays} dias` : ""} · {recurrence.category.name} · Próxima: {recurrence.nextDueDate}{recurrence.endsOn ? ` · Até ${recurrence.endsOn}` : ""}</div><div className="muted">Sugestão {money(recurrence.defaultAmount)} · {statusName[recurrence.status]}</div></div><div className="row-actions">{recurrence.status !== "ENDED" && <form action={recurrenceStatusAction}><input type="hidden" name="id" value={recurrence.id} /><input type="hidden" name="action" value={recurrence.status === "ACTIVE" ? "pause" : "resume"} /><button className="button secondary">{recurrence.status === "ACTIVE" ? "Pausar" : "Retomar"}</button></form>}{recurrence.status !== "ENDED" && <form action={recurrenceStatusAction}><input type="hidden" name="id" value={recurrence.id} /><input type="hidden" name="action" value="end" /><button className="button secondary">Encerrar</button></form>}</div></article>)}{!data.recurrences.length && <div className="empty">Nenhuma programação cadastrada.</div>}</div>

      <h2 className="section-title">Ocorrências próximas</h2>
      <div className="list">{data.occurrences.map((occurrence) => <article className={`list-row ${occurrence.status === "SKIPPED" ? "voided" : ""}`} key={occurrence.id}><div><strong>{occurrence.recurrence.description} · {occurrence.scheduledDate}</strong><div className="muted">{occurrence.recurrence.category.name} · {statusName[occurrence.status]} · {occurrence.confirmedAmount ? money(occurrence.confirmedAmount) : `Sugestão ${money(occurrence.suggestedAmount)}`}</div></div>{occurrence.status === "PENDING" && <div className="row-actions"><form action={confirmOccurrenceAction}><input type="hidden" name="id" value={occurrence.id} /><label className="field compact-field">Valor confirmado (opcional)<input name="amount" inputMode="decimal" placeholder={occurrence.suggestedAmount} /></label><button className="button">Confirmar</button></form><form action={skipOccurrenceAction}><input type="hidden" name="id" value={occurrence.id} /><button className="button secondary">Ignorar</button></form></div>}</article>)}{!data.occurrences.length && <div className="empty">Sem ocorrências nos próximos 90 dias. Use “Atualizar previsões” para gerar mais.</div>}</div>
    </section>
  </main>;
}
