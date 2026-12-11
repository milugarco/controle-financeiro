"use client";

import { FormEvent, useState } from "react";
import { ThemeToggle } from "@/components/theme-provider";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export function ResetPasswordForm({ token }: { token: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    const result = await authClient.resetPassword({ newPassword: password, token });
    setBusy(false);
    setMessage(result.error ? "O link é inválido ou expirou. Solicite uma nova redefinição." : "Senha atualizada. Você já pode entrar.");
  }

  return <main className="shell">
    <header className="topbar"><Link className="brand" href="/">finanças<span>a dois</span></Link><ThemeToggle /></header>
    <section className="card form-card"><div className="eyebrow">Recuperação de acesso</div><h1 style={{ fontSize: 32 }}>Escolha uma nova senha</h1>
      {!token ? <p className="form-error">Link ausente. Solicite uma nova redefinição.</p> : <form onSubmit={submit}>
        <div className="field"><label htmlFor="password">Nova senha</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></div>
        {message && <p className={message.startsWith("Senha") ? "notice-success" : "form-error"} role="status">{message}</p>}
        <button className="button" type="submit" disabled={busy} style={{ width: "100%" }}>{busy ? "Salvando…" : "Atualizar senha"}</button>
      </form>}
    </section>
  </main>;
}
