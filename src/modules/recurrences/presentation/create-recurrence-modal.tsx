"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { createRecurrenceAction, updateRecurrenceAction } from "@/modules/recurrences/presentation/actions";

type Category = { id: string; name: string; type: "INCOME" | "EXPENSE" };
type EditableCategory = Category & { isActive: boolean };
type Recurrence = {
  id: string;
  description: string;
  defaultAmount: string;
  type: "INCOME" | "EXPENSE";
  categoryId: string;
  frequency: "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM";
  intervalDays: number | null;
  monthlyAnchorDay: number | null;
  startsOn: string;
  endsOn: string | null;
  status: "ACTIVE" | "PAUSED" | "ENDED";
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return <button className="button" type="submit" disabled={pending}>{pending ? "Salvando…" : "Salvar programação"}</button>;
}

export function CreateRecurrenceModal({ categories, month, today }: { categories: Category[]; month: string; today: string }) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => setOpen(false);

  return <>
    <button className="floating-create" type="button" onClick={() => setOpen(true)}>
      <span aria-hidden="true">+</span> Nova programação
    </button>
    {open && <dialog ref={dialogRef} className="app-modal recurrence-modal" aria-labelledby="create-recurrence-title" onCancel={close} onClick={(event) => {
      if (event.target === event.currentTarget) close();
    }}>
      <div className="modal-heading">
        <div><p className="eyebrow">Contas e entradas recorrentes</p><h2 id="create-recurrence-title">Nova programação</h2></div>
        <button className="icon-button" type="button" aria-label="Fechar janela" onClick={close}>×</button>
      </div>
      <p className="muted recurrence-modal-intro">Defina a frequência e o valor previsto. Você confirma o valor de cada ocorrência quando ela chegar.</p>
      {categories.length ? <form action={createRecurrenceAction} className="modal-form recurrence-modal-form">
        <input type="hidden" name="month" value={month} />
        <label className="field">Descrição<input name="description" autoFocus required maxLength={120} placeholder="Ex.: aluguel" /></label>
        <div className="recurrence-modal-grid">
          <label className="field">Tipo<select name="type" defaultValue="EXPENSE"><option value="EXPENSE">Despesa</option><option value="INCOME">Receita</option></select></label>
          <label className="field">Valor previsto<input name="amount" inputMode="decimal" placeholder="0,00" required /></label>
        </div>
        <label className="field">Categoria<select name="categoryId" required defaultValue=""><option value="" disabled>Selecione uma categoria</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name} — {category.type === "INCOME" ? "Receita" : "Despesa"}</option>)}</select></label>
        <div className="recurrence-modal-grid">
          <label className="field">Frequência<select name="frequency" defaultValue="MONTHLY"><option value="MONTHLY">Mensal</option><option value="WEEKLY">Semanal</option><option value="DAILY">Diária</option><option value="CUSTOM">A cada intervalo de dias</option></select></label>
          <label className="field">Intervalo personalizado<input type="number" name="intervalDays" min={1} max={365} placeholder="Deixe em branco se não se aplica" /></label>
        </div>
        <div className="recurrence-modal-grid">
          <label className="field">Começa em<input type="date" name="startsOn" required defaultValue={today} /></label>
          <label className="field">Termina em <span>(opcional)</span><input type="date" name="endsOn" /></label>
        </div>
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={close}>Cancelar</button>
          <SubmitButton />
        </div>
      </form> : <div className="empty recurrence-modal-empty">Cadastre uma categoria ativa antes de criar uma programação. <Link href="/categories">Ir para categorias</Link></div>}
    </dialog>}
  </>;
}

export function EditRecurrenceModal({ recurrence, categories, month }: { recurrence: Recurrence; categories: EditableCategory[]; month: string }) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => setOpen(false);

  return <>
    <button className="button secondary" type="button" onClick={() => setOpen(true)}>Editar</button>
    {open && <dialog ref={dialogRef} className="app-modal recurrence-modal" aria-labelledby={`edit-recurrence-title-${recurrence.id}`} onCancel={close} onClick={(event) => {
      if (event.target === event.currentTarget) close();
    }}>
      <div className="modal-heading">
        <div><p className="eyebrow">Programação recorrente</p><h2 id={`edit-recurrence-title-${recurrence.id}`}>Editar programação</h2></div>
        <button className="icon-button" type="button" aria-label="Fechar janela" onClick={close}>×</button>
      </div>
      <p className="muted recurrence-modal-intro">As ocorrências já confirmadas ou ignoradas permanecem no histórico. As próximas previsões pendentes serão atualizadas.</p>
      <form action={updateRecurrenceAction} className="modal-form recurrence-modal-form">
        <input type="hidden" name="id" value={recurrence.id} />
        <input type="hidden" name="month" value={month} />
        <label className="field">Descrição<input name="description" autoFocus required maxLength={120} defaultValue={recurrence.description} /></label>
        <div className="recurrence-modal-grid">
          <label className="field">Tipo<select name="type" defaultValue={recurrence.type}><option value="EXPENSE">Despesa</option><option value="INCOME">Receita</option></select></label>
          <label className="field">Valor previsto<input name="amount" inputMode="decimal" required defaultValue={recurrence.defaultAmount} /></label>
        </div>
        <label className="field">Categoria<select name="categoryId" required defaultValue={recurrence.categoryId}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name} — {category.type === "INCOME" ? "Receita" : "Despesa"}{!category.isActive ? " (inativa)" : ""}</option>)}</select></label>
        <div className="recurrence-modal-grid">
          <label className="field">Frequência<select name="frequency" defaultValue={recurrence.frequency}><option value="MONTHLY">Mensal</option><option value="WEEKLY">Semanal</option><option value="DAILY">Diária</option><option value="CUSTOM">A cada intervalo de dias</option></select></label>
          <label className="field">Intervalo personalizado<input type="number" name="intervalDays" min={1} max={365} placeholder="Deixe em branco se não se aplica" defaultValue={recurrence.intervalDays ?? ""} /></label>
        </div>
        <div className="recurrence-modal-grid">
          <label className="field">Começa em<input type="date" name="startsOn" required defaultValue={recurrence.startsOn} /></label>
          <label className="field">Termina em <span>(opcional)</span><input type="date" name="endsOn" defaultValue={recurrence.endsOn ?? ""} /></label>
        </div>
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={close}>Cancelar</button>
          <SubmitButton />
        </div>
      </form>
    </dialog>}
  </>;
}
