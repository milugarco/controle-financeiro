"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { closeDashboardMonth, type MonthCloseFormState } from "@/modules/dashboard/presentation/actions";

function money(value: string) {
  const negative = value.startsWith("-");
  const [whole, cents] = (negative ? value.slice(1) : value).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}R$ ${grouped},${cents}`;
}

function CloseDialog({
  month,
  monthLabel,
  balance,
  pendingCount,
  onClose
}: {
  month: string;
  monthLabel: string;
  balance: string;
  pendingCount: number;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [state, action, pending] = useActionState<MonthCloseFormState, FormData>(closeDashboardMonth, {});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    if (state.success) {
      onClose();
      router.refresh();
    }
  }, [state, onClose, router]);

  const nextMonth = (() => {
    const [year, monthNumber] = month.split("-").map(Number);
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(year, monthNumber, 1);
    return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
  })();

  return <dialog ref={dialogRef} className="app-modal" aria-labelledby="close-month-title" onCancel={onClose} onClick={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <div className="modal-heading"><div><p className="eyebrow">Fechamento mensal</p><h2 id="close-month-title">Fechar {monthLabel}?</h2></div><button className="icon-button" type="button" aria-label="Fechar janela" onClick={onClose}>×</button></div>
    <div className="close-summary">
      <span>Saldo do período</span><strong className={balance.startsWith("-") ? "expense" : "income"}>{money(balance)}</strong>
    </div>
    <p className="muted">O saldo será registrado como {balance.startsWith("-") ? "despesa" : balance === "0.00" ? "nenhuma movimentação" : "receita"} em 1º de {nextMonth}.</p>
    <p className="close-warning">Após o fechamento, não será possível editar ou estornar movimentações deste mês.</p>
    {pendingCount > 0 && <p className="form-error" role="status">Resolva as {pendingCount} ocorrências recorrentes pendentes antes de fechar.</p>}
    {state.message && <p className={state.success ? "notice-success" : "form-error"} role={state.success ? "status" : "alert"}>{state.message}</p>}
    <form action={action} className="modal-actions">
      <input type="hidden" name="month" value={month} />
      <button type="button" className="button secondary" onClick={onClose}>Cancelar</button>
      <button className="button" type="submit" disabled={pending || pendingCount > 0}>{pending ? "Fechando…" : "Confirmar fechamento"}</button>
    </form>
  </dialog>;
}

export function MonthClosePanel({
  month,
  currentMonth,
  monthLabel,
  balance,
  pendingCount,
  closed
}: {
  month: string;
  currentMonth: string;
  monthLabel: string;
  balance: string;
  pendingCount: number;
  closed: { closingBalance: string; closedAt: string } | null;
}) {
  const [open, setOpen] = useState(false);
  if (month >= currentMonth) return null;

  if (closed) {
    return <section className="month-close-card closed-month-card" aria-label={`Fechamento de ${monthLabel}`}>
      <span className="close-status-icon" aria-hidden="true">✓</span>
      <div><p className="eyebrow">Período encerrado</p><h2>{monthLabel} está fechado</h2><p className="muted">Saldo final: <strong>{money(closed.closingBalance)}</strong>. Não é mais possível alterar movimentações deste mês.</p></div>
    </section>;
  }

  return <>
    <section className="month-close-card">
      <span className="close-status-icon" aria-hidden="true">↗</span>
      <div className="close-card-copy"><p className="eyebrow">Fechamento mensal</p><h2>Encerre {monthLabel}</h2><p className="muted">O saldo restante será transportado para o mês seguinte como movimentação do sistema.</p></div>
      <button className="button secondary" type="button" onClick={() => setOpen(true)}>Revisar e fechar</button>
    </section>
    {open && <CloseDialog month={month} monthLabel={monthLabel} balance={balance} pendingCount={pendingCount} onClose={() => setOpen(false)} />}
  </>;
}
