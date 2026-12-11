"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadRecentTransactions } from "@/modules/dashboard/presentation/actions";

type RecentTransaction = {
  id: string;
  description: string;
  amount: string;
  type: "INCOME" | "EXPENSE";
  date: string;
  category: { name: string };
};

function currency(value: string) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value));
}

function localDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

export function RecentTransactions({ initialItems, initialCursor }: { initialItems: RecentTransaction[]; initialCursor?: string }) {
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef(initialCursor);
  const loadingRef = useRef(false);

  const loadNext = useCallback(async () => {
    if (!cursorRef.current || loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError(false);
    try {
      const result = await loadRecentTransactions(cursorRef.current);
      setItems((current) => [...current, ...result.items]);
      cursorRef.current = result.nextCursor;
      setCursor(result.nextCursor);
    } catch {
      setError(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const root = scrollRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel || !cursor || error) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void loadNext();
    }, { root, rootMargin: "0px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [cursor, error, loadNext]);

  return <section className="recent-section" aria-labelledby="recent-title">
    <div className="section-heading"><div><p className="eyebrow">Atividade</p><h2 className="section-title" id="recent-title">Movimentações recentes</h2><p className="muted recent-intro">As últimas movimentações do núcleo, da mais nova para a mais antiga.</p></div><Link href="/transactions">Ver histórico <span aria-hidden="true">→</span></Link></div>
    <div className="recent-scroll-area" ref={scrollRef} tabIndex={0} aria-label="Lista de movimentações recentes" aria-busy={loading}>
      {items.length ? <div className="recent-scroll-list">{items.map((item) => <article className="recent-item" key={item.id}>
        <span className={`recent-type-icon ${item.type === "INCOME" ? "recent-type-income" : "recent-type-expense"}`} aria-hidden="true">{item.type === "INCOME" ? "↗" : "↘"}</span>
        <div className="recent-item-copy"><strong>{item.description}</strong><span><time dateTime={item.date}>{localDate(item.date)}</time><i aria-hidden="true">·</i>{item.category.name}</span></div>
        <strong className={`recent-item-amount ${item.type === "INCOME" ? "income" : "expense"}`}>{item.type === "INCOME" ? "+" : "−"}{currency(item.amount)}</strong>
      </article>)}</div> : <div className="empty">Ainda não há movimentações confirmadas.</div>}
      {cursor && <div className="recent-scroll-sentinel" ref={sentinelRef}>
        {error ? <><p className="form-error" role="alert">Não foi possível carregar mais movimentações.</p><button className="button secondary" type="button" onClick={() => void loadNext()}>Tentar novamente</button></> : loading ? <p role="status">Carregando mais movimentações…</p> : <span className="sr-only">Role para carregar movimentações anteriores.</span>}
      </div>}
      {!cursor && items.length > 0 && <p className="recent-end-note">Você chegou ao início do histórico.</p>}
    </div>
    <p className="recent-count" aria-live="polite">{items.length} {items.length === 1 ? "movimentação carregada" : "movimentações carregadas"}</p>
  </section>;
}
