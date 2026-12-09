import Link from "next/link";

export default function HomePage() {
  return <main className="shell">
    <header className="topbar"><div className="brand">finanças<span>a dois</span></div><Link className="button secondary" href="/login">Entrar</Link></header>
    <section className="page" style={{ paddingTop: "clamp(70px, 14vh, 150px)" }}>
      <div className="eyebrow">Organização compartilhada, decisões mais leves</div>
      <h1>O dinheiro do casal,<br />em uma visão só.</h1>
      <p className="muted" style={{ maxWidth: 520 }}>Acompanhem receitas, despesas e contas programadas com clareza. Cada pessoa participa, e o histórico fica disponível para os dois.</p>
      <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}><Link className="button" href="/register">Criar conta</Link><Link className="button secondary" href="/login">Já tenho conta</Link></div>
      <div className="grid" style={{ maxWidth: 850 }}>
        <div className="card"><div className="eyebrow">01</div><h2>Visão compartilhada</h2><p className="muted">Um núcleo financeiro para os dois acompanharem juntos.</p></div>
        <div className="card"><div className="eyebrow">02</div><h2>Valores claros</h2><p className="muted">Histórico organizado e lançamentos com responsável identificado.</p></div>
        <div className="card"><div className="eyebrow">03</div><h2>Privacidade primeiro</h2><p className="muted">Os dados ficam isolados por núcleo financeiro.</p></div>
      </div>
    </section>
  </main>;
}
