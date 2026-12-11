import { redirect } from "next/navigation";
import { ThemeToggle } from "@/components/theme-provider";
import { BrandLogo } from "@/components/brand-logo";
import { requireMembership } from "@/modules/households/application/require-membership";
import { AcceptInvitationForm, CreateHouseholdForm } from "@/modules/households/presentation/setup-forms";

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const current = await requireMembership();
  if (!current) redirect("/login");
  if (current.membership) redirect("/dashboard");
  const { error } = await searchParams;
  return <main className="shell">
    <header className="topbar"><BrandLogo /><ThemeToggle /></header>
    <section className="page" style={{ maxWidth: 720 }}>
      <div className="eyebrow">Seu espaço compartilhado</div><h1>Vamos organizar o núcleo</h1>
      <p className="muted">Crie um núcleo e convide a outra pessoa, ou use o código de convite que ela compartilhou com você.</p>
      {error && <p className="form-error">Não foi possível concluir. Confira o código e tente novamente.</p>}
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
        <div className="card"><h2>Criar núcleo</h2><p className="muted">Você será o responsável pelo convite do segundo participante.</p><CreateHouseholdForm /></div>
        <div className="card"><h2>Usar convite</h2><p className="muted">A pessoa que criou o núcleo pode gerar um código de uso único.</p><AcceptInvitationForm /></div>
      </div>
    </section>
  </main>;
}
