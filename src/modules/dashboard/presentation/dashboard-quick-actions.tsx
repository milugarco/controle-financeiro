"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { createDashboardCategory, createDashboardTransaction, type DashboardFormState } from "@/modules/dashboard/presentation/actions";

type Category = { id: string; name: string; type: "INCOME" | "EXPENSE"; isActive: boolean };

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return <dialog ref={dialogRef} className="app-modal" aria-labelledby="modal-title" onCancel={onClose} onClick={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <div className="modal-heading"><div><p className="eyebrow">Ação rápida</p><h2 id="modal-title">{title}</h2></div><button className="icon-button" type="button" aria-label="Fechar janela" onClick={onClose}>×</button></div>
    {children}
  </dialog>;
}

function FormFeedback({ state }: { state: DashboardFormState }) {
  if (!state.message) return null;
  return <p className={state.success ? "notice-success" : "form-error"} role={state.success ? "status" : "alert"}>{state.message}</p>;
}

function TransactionModalForm({ categories, today, onDone, onAddCategory }: { categories: Category[]; today: string; onDone: () => void; onAddCategory: () => void }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createDashboardTransaction, {});
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const availableCategories = categories.filter((category) => category.isActive && category.type === type);

  useEffect(() => {
    if (state.success) {
      onDone();
      router.refresh();
    }
  }, [state, onDone, router]);

  return <form action={action} className="modal-form">
    <label className="field">Descrição<input name="description" autoFocus required maxLength={120} placeholder="Ex.: Mercado da semana" /></label>
    <div className="modal-form-grid">
      <label className="field">Tipo<select name="type" value={type} onChange={(event) => setType(event.target.value as "INCOME" | "EXPENSE")}><option value="EXPENSE">Despesa</option><option value="INCOME">Receita</option></select></label>
      <label className="field">Valor<input name="amount" inputMode="decimal" placeholder="0,00" required /></label>
    </div>
    <div className="modal-form-grid">
      <label className="field">Data<input type="date" name="occurredOn" required defaultValue={today} /></label>
      <label className="field">Categoria<select name="categoryId" required defaultValue="" disabled={!availableCategories.length}><option value="" disabled>Selecione uma categoria</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
    </div>
    {!availableCategories.length && <div className="empty modal-empty">Crie uma categoria de {type === "EXPENSE" ? "despesa" : "receita"} para continuar. <button type="button" className="text-button" onClick={onAddCategory}>Criar categoria</button></div>}
    <label className="field">Observações <span className="muted">(opcional)</span><textarea name="notes" rows={2} maxLength={1000} placeholder="Algum detalhe para lembrar?" /></label>
    <FormFeedback state={state} />
    <div className="modal-actions"><button type="button" className="button secondary" onClick={onDone}>Cancelar</button><button className="button" type="submit" disabled={pending || !availableCategories.length}>{pending ? "Salvando…" : "Salvar movimentação"}</button></div>
  </form>;
}

function CategoryModalForm({ onDone, onSaved }: { onDone: () => void; onSaved: () => void }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createDashboardCategory, {});

  useEffect(() => {
    if (state.success) {
      router.refresh();
      onSaved();
    }
  }, [state, onSaved, router]);

  return <form action={action} className="modal-form">
    <label className="field">Nome<input name="name" autoFocus required maxLength={60} placeholder="Ex.: Moradia" /></label>
    <label className="field">Tipo<select name="type" defaultValue="EXPENSE"><option value="EXPENSE">Despesa</option><option value="INCOME">Receita</option></select></label>
    <FormFeedback state={state} />
    <div className="modal-actions"><button type="button" className="button secondary" onClick={onDone}>Cancelar</button><button className="button" type="submit" disabled={pending}>{pending ? "Salvando…" : "Criar categoria"}</button></div>
  </form>;
}

export function DashboardQuickActions({ categories, today, month, isOwner, initialModal }: { categories: Category[]; today: string; month: string; isOwner: boolean; initialModal?: "transaction" | "category" }) {
  const [modal, setModal] = useState<"transaction" | "category" | null>(initialModal ?? null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [returnToTransaction, setReturnToTransaction] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);
  const closeModal = () => setModal(null);
  const openCategoryForTransaction = () => {
    setMenuOpen(false);
    setReturnToTransaction(true);
    setModal("category");
  };
  const openTransaction = () => { setMenuOpen(false); setModal("transaction"); };
  const openCategory = () => { setMenuOpen(false); setModal("category"); };
  const categorySaved = () => {
    setModal(returnToTransaction ? "transaction" : null);
    setReturnToTransaction(false);
  };

  return <>
    <div className={`quick-menu-root ${menuOpen ? "is-open" : ""}`} ref={menuRef}>
      <nav className="quick-menu-panel" id="dashboard-quick-menu" aria-label="Ações rápidas" hidden={!menuOpen}>
        <Link className="quick-menu-item" href="/dashboard" onClick={() => setMenuOpen(false)}><span className="quick-menu-icon">⌂</span><span><strong>Painel</strong><small>Resumo do núcleo</small></span></Link>
        <button type="button" className="quick-menu-item" onClick={openTransaction}><span className="quick-menu-icon quick-menu-primary">＋</span><span><strong>Nova movimentação</strong><small>Adicionar receita ou despesa</small></span></button>
        <button type="button" className="quick-menu-item" onClick={openCategory}><span className="quick-menu-icon">▦</span><span><strong>Nova categoria</strong><small>Organizar lançamentos</small></span></button>
        <Link className="quick-menu-item" href="/transactions" onClick={() => setMenuOpen(false)}><span className="quick-menu-icon">↗</span><span><strong>Movimentações</strong><small>Consultar e filtrar histórico</small></span></Link>
        <Link className="quick-menu-item" href={`/recurrences?month=${month}`} onClick={() => setMenuOpen(false)}><span className="quick-menu-icon">⟳</span><span><strong>Programações</strong><small>Ver contas recorrentes</small></span></Link>
        <Link className="quick-menu-item" href="/categories" onClick={() => setMenuOpen(false)}><span className="quick-menu-icon">☷</span><span><strong>Categorias</strong><small>Gerenciar categorias</small></span></Link>
        {isOwner && <Link className="quick-menu-item" href="/history" onClick={() => setMenuOpen(false)}><span className="quick-menu-icon">◷</span><span><strong>Histórico</strong><small>Auditoria do núcleo</small></span></Link>}
      </nav>
      <button ref={triggerRef} type="button" className="quick-menu-trigger" aria-expanded={menuOpen} aria-controls="dashboard-quick-menu" aria-label={menuOpen ? "Fechar ações rápidas" : "Abrir ações rápidas"} title={menuOpen ? "Fechar ações rápidas" : "Ações rápidas"} onClick={() => setMenuOpen((open) => !open)}>
        <span className="quick-menu-trigger-glyph" aria-hidden="true">{menuOpen ? "×" : "＋"}</span>
      </button>
    </div>
    {modal === "transaction" && <Modal title="Nova movimentação" onClose={closeModal}><TransactionModalForm categories={categories} today={today} onDone={closeModal} onAddCategory={openCategoryForTransaction} /></Modal>}
    {modal === "category" && <Modal title="Nova categoria" onClose={closeModal}><CategoryModalForm onDone={closeModal} onSaved={categorySaved} /></Modal>}
  </>;
}
