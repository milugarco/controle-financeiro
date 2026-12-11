import Link from "next/link";
import { ThemeToggle } from "@/components/theme-provider";
import { BrandLogo } from "@/components/brand-logo";

export default function EmailVerifiedPage() {
  return <main className="shell">
    <header className="topbar"><BrandLogo /><ThemeToggle /></header>
    <section className="card form-card">
      <div className="eyebrow">Email confirmado</div>
      <h1 style={{ fontSize: 32 }}>{"Sua conta est\u00e1 pronta."}</h1>
      <p className="muted">{"Agora voc\u00ea pode entrar e continuar a configura\u00e7\u00e3o do n\u00facleo financeiro."}</p>
      <Link className="button" href="/login" style={{ display: "block", textAlign: "center", marginTop: 20 }}>Entrar</Link>
    </section>
  </main>;
}
