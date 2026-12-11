# ADR 0009: Trilha de auditoria do núcleo

## Estado

Aceita em 2026-12-11.

## Contexto

O núcleo precisa identificar autores e mudanças em movimentações e operações relacionadas, com consulta reservada ao dono.

## Decisão

- Persistir eventos append-only pela aplicação em `AuditLog`, escopados ao núcleo e ao usuário autor.
- Gravar mudanças financeiras e de configuração no mesmo commit da operação correspondente.
- Armazenar snapshots limitados aos campos relevantes; valores monetários são strings decimais. Observações livres, senhas, tokens, IPs e agentes de usuário ficam de fora.
- Não registrar eventos de login ou de sessão na trilha de auditoria.
- Restringir leitura de histórico ao papel `OWNER` no servidor, com período validado e paginação limitada.

## Consequências

- Auditoria e alterações de domínio são atômicas nos fluxos que usam serviços transacionais.
- Uma migration remove eventos de sessão existentes e elimina essa ação do enum de auditoria.
- Exclusão do usuário/núcleo com auditoria vinculada exige política de retenção explícita; as FKs `RESTRICT` preservam o histórico.
