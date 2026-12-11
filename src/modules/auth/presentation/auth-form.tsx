"use client";

import { FormEvent, useState } from "react";
import { ThemeToggle } from "@/components/theme-provider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

const copy = {
  createFailed: "N\u00e3o foi poss\u00edvel criar a conta. Confira os dados e tente novamente.",
  loginFailed: "N\u00e3o foi poss\u00edvel entrar. Confira os dados ou confirme seu email.",
  requestFailed: "N\u00e3o foi poss\u00edvel concluir agora. Tente novamente em instantes.",
  resendFailed: "N\u00e3o foi poss\u00edvel reenviar o link agora. Tente novamente em instantes.",
  resendButton: "Reenviar email de confirma\u00e7\u00e3o"
};

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPendingEmail("");
    setBusy(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");

    try {
      const result = isRegister
        ? await authClient.signUp.email({
            name: String(form.get("name") ?? "").trim(),
            email,
            password,
            callbackURL: `${window.location.origin}/email-verified`
          })
        : await authClient.signIn.email({ email, password });

      if (result.error) {
        setError(isRegister ? copy.createFailed : copy.loginFailed);
        setPendingEmail(email);
        return;
      }

      if (isRegister && !result.data?.token) {
        setPendingEmail(email);
        setNotice("Conta criada. Confira seu email; se o link não chegar, use o botão abaixo para reenviar.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(copy.requestFailed);
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    if (!pendingEmail) return;
    setError("");
    setNotice("");
    setResending(true);
    try {
      const result = await authClient.sendVerificationEmail({
        email: pendingEmail,
        callbackURL: `${window.location.origin}/email-verified`
      });
      if (result.error) throw new Error("Verification email request failed");
      setNotice("Pedido de reenvio recebido. Confira sua caixa de entrada e spam; se o link não chegar, tente novamente.");
    } catch {
      setError(copy.resendFailed);
    } finally {
      setResending(false);
    }
  }

  return <main className="shell">
    <header className="topbar"><Link className="brand" href="/">{"finan\u00e7as"}<span>a dois</span></Link><ThemeToggle /></header>
    <section className="card form-card">
      <div className="eyebrow">Conta segura</div>
      <h1 style={{ fontSize: 32 }}>{isRegister ? "Comece por voc\u00ea" : "Que bom ter voc\u00ea de volta"}</h1>
      <p className="muted">{isRegister ? "Crie sua conta para montar o n\u00facleo financeiro compartilhado." : "Entre para acessar o espa\u00e7o financeiro de voc\u00eas."}</p>
      <form method="post" onSubmit={submit}>
        {isRegister && <div className="field"><label htmlFor="name">Nome</label><input id="name" name="name" autoComplete="name" minLength={2} maxLength={80} required /></div>}
        <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" maxLength={254} required /></div>
        <div className="field"><label htmlFor="password">Senha</label><input id="password" name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={8} maxLength={128} required /></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="notice-success" role="status">{notice}</p>}
        <button className="button" type="submit" disabled={busy} style={{ width: "100%", marginTop: 10 }}>{busy ? "Aguarde..." : isRegister ? "Criar conta" : "Entrar"}</button>
      </form>
      {pendingEmail && <button className="muted" type="button" onClick={resendVerification} disabled={resending} style={{ display: "block", marginTop: 16, padding: 0, border: 0, background: "transparent", cursor: "pointer" }}>
        {resending ? "Enviando..." : copy.resendButton}
      </button>}
      {!isRegister && <nav className="auth-footer-links" aria-label="Opções da conta"><Link className="muted" href="/forgot-password">Esqueci minha senha</Link><Link className="muted" href="/register">Criar conta</Link></nav>}
      {isRegister && <nav className="auth-footer-links" aria-label="Opções da conta"><span className="muted">Já tem uma conta?</span><Link className="muted" href="/login">Entrar</Link></nav>}
    </section>
  </main>;
}
