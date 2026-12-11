"use client";

import { FormEvent, useState } from "react";
import { ThemeToggle } from "@/components/theme-provider";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim().toLowerCase();
    await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setBusy(false);
    setMessage("Se houver uma conta para esse email, enviaremos um link para redefinir a senha.");
  }

  return <main className="shell">
    <header className="topbar"><Link className="brand" href="/">finanças<span>a dois</span></Link><ThemeToggle /></header>
    <section className="card form-card">
      <div className="eyebrow">Recuperação de acesso</div><h1 style={{ fontSize: 32 }}>Redefinir senha</h1>
      <p className="muted">Informe o email da sua conta. Se ele estiver cadastrado, enviaremos um link temporário.</p>
      <form onSubmit={submit}>
        <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
        {message && <p className="notice-success" role="status">{message}</p>}
        <button className="button" type="submit" disabled={busy} style={{ width: "100%" }}>{busy ? "Enviando…" : "Enviar link"}</button>
      </form>
    </section>
  </main>;
}
