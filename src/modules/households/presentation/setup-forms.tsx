"use client";

import { useActionState } from "react";
import { acceptHouseholdInvitation, createHousehold, createHouseholdInvitation } from "@/modules/households/presentation/actions";

export function CreateHouseholdForm() {
  return <form action={createHousehold}>
    <div className="field"><label htmlFor="name">Nome do núcleo financeiro</label><input id="name" name="name" placeholder="Ex.: Nossa casa" maxLength={80} required /></div>
    <button className="button" type="submit">Criar núcleo</button>
  </form>;
}

export function AcceptInvitationForm() {
  return <form action={acceptHouseholdInvitation}>
    <div className="field"><label htmlFor="token">Código do convite</label><input id="token" name="token" autoComplete="off" minLength={32} maxLength={128} required /></div>
    <button className="button secondary" type="submit">Entrar no núcleo</button>
  </form>;
}

type InviteState = { inviteCode?: string; error?: string };
async function createInviteAction(_previousState: InviteState, _formData: FormData): Promise<InviteState> {
  void _previousState;
  void _formData;
  return createHouseholdInvitation();
}

export function InviteForm() {
  const [state, action, pending] = useActionState(createInviteAction, {});
  return <form action={action}>
    <button className="button secondary" type="submit" disabled={pending}>{pending ? "Criando…" : "Gerar código de convite"}</button>
    {state.error && <p className="form-error" role="status">{state.error}</p>}
    {state.inviteCode && <div className="empty" style={{ marginTop: 14 }}><p>Envie este código ao outro participante. Ele expira em 3 dias e só pode ser usado uma vez.</p><code style={{ wordBreak: "break-all" }}>{state.inviteCode}</code></div>}
  </form>;
}
