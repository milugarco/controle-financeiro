import Link from "next/link";
import type { CSSProperties } from "react";
import { ThemeToggle } from "@/components/theme-provider";
import { BrandLogo } from "@/components/brand-logo";

export default function HomePage() {
  return <main className="shell">
    <header className="topbar landing-topbar"><BrandLogo /><div className="landing-header-actions"><ThemeToggle /><Link className="button secondary" href="/login">Entrar</Link></div></header>
    <section className="page landing-page">
      <div className="landing-layout"><div className="landing-hero">
        <div className="eyebrow">Organização compartilhada, decisões mais leves</div>
        <h1>O dinheiro do casal,<br />em uma visão só.</h1>
        <p className="muted landing-copy">Acompanhem receitas, despesas e contas programadas com clareza. Cada pessoa participa, e o histórico fica disponível para os dois.</p>
        <div className="landing-actions"><Link className="button landing-primary-cta" href="/register">Criar conta<span aria-hidden="true">↗</span></Link><Link className="button secondary" href="/login">Já tenho conta</Link></div>
        <div className="landing-trust"><span aria-hidden="true">✦</span> Feito para organizar a vida financeira a dois</div>
      </div>
      <div className="product-preview-wrap" aria-label="Prévia demonstrativa do painel financeiro">
        <div className="preview-orbit preview-orbit-one" aria-hidden="true" /><div className="preview-orbit preview-orbit-two" aria-hidden="true" />
        <div className="preview-float preview-float-income"><span>↗</span><div><small>Receita do mês</small><strong>R$ 8.450,00</strong></div></div>
        <div className="preview-float preview-float-saved"><span>✓</span><div><small>Organização em dia</small><strong>3 contas previstas</strong></div></div>
        <div className="product-preview card">
          <div className="preview-topline"><div><span className="preview-kicker">PRÉVIA DO PRODUTO</span><strong>Visão do núcleo</strong></div><span className="preview-month">DEZ 2026</span></div>
          <div className="preview-balance"><span>Saldo disponível</span><strong>R$ 4.280,50</strong><small><i /> Atualizado com as movimentações</small></div>
          <div className="preview-metrics"><div><span><i className="preview-dot dot-income" />Receitas</span><strong>R$ 8.450</strong></div><div><span><i className="preview-dot dot-expense" />Despesas</span><strong>R$ 4.169</strong></div></div>
          <div className="preview-chart-heading"><strong>Fluxo do mês</strong><span>Entradas e saídas</span></div>
          <div className="preview-chart" aria-hidden="true"><div className="preview-gridline" /><div className="preview-gridline" /><div className="preview-gridline" /><div className="preview-bars">{[[46,28],[72,42],[54,34],[90,55],[66,38],[100,62],[78,48]].map(([income, expense], index) => <div className="preview-bar-pair" key={index}><i style={{ "--bar-height": `${income}%`, "--bar-delay": `${index * 70}ms` } as CSSProperties} /><i style={{ "--bar-height": `${expense}%`, "--bar-delay": `${index * 70 + 35}ms` } as CSSProperties} /></div>)}</div><div className="preview-chart-days"><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span><span>Dom</span></div></div>
          <div className="preview-recent"><div><strong>Movimentações recentes</strong><span>Ver todas <b>→</b></span></div><article><i className="preview-transaction-icon icon-market">⌂</i><span><strong>Mercado</strong><small>Hoje · Alimentação</small></span><b className="preview-expense">− R$ 286,40</b></article><article><i className="preview-transaction-icon icon-salary">↗</i><span><strong>Salário</strong><small>Ontem · Camila</small></span><b className="preview-income">+ R$ 4.200,00</b></article></div>
          <div className="preview-demo-label">Exemplo ilustrativo · dados fictícios</div>
        </div>
      </div></div>
      <div className="grid landing-features">
        <div className="card landing-feature-card"><div className="landing-feature-icon feature-icon-cyan">◫</div><div className="eyebrow">01 · ACOMPANHEM</div><h2>Uma visão para os dois</h2><p className="muted">Receitas, despesas e saldo do núcleo em um painel simples de entender.</p></div>
        <div className="card landing-feature-card"><div className="landing-feature-icon feature-icon-magenta">⟳</div><div className="eyebrow">02 · ORGANIZEM</div><h2>Contas no ritmo da casa</h2><p className="muted">Programem recorrências e acompanhem o que está por vir.</p></div>
        <div className="card landing-feature-card"><div className="landing-feature-icon feature-icon-violet">◷</div><div className="eyebrow">03 · DECIDAM</div><h2>Histórico com contexto</h2><p className="muted">Saibam o que mudou, quando aconteceu e quem fez cada alteração.</p></div>
      </div>
    </section>
  </main>;
}
