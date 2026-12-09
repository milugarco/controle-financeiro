# Instruções de trabalho

## Princípios

- Priorizar confidencialidade financeira, integridade dos dados e simplicidade de uso.
- Manter regras de negócio no domínio/aplicação; UI e handlers não consultam Prisma diretamente.
- Validar toda entrada e autorização no servidor. Nunca autorizar apenas por IDs enviados pelo cliente.
- Usar Decimal para valores e datas civis para datas financeiras.
- Operações dependentes devem ser atômicas e idempotentes quando houver repetição possível.
- Seguir TDD para regras críticas financeiras, recorrências e autorização.
- Não declarar fase concluída sem atender seus critérios de aceite em `docs/ROADMAP.md`.
- Registrar mudanças arquiteturais relevantes como ADR em `docs/adr/`.

## Andamento

A Fase 0 foi aprovada. A Fase 1 está em execução. Não avançar para funcionalidades das fases 2–4 sem concluir e registrar os critérios da Fase 1.

## Revisões necessárias antes de release

Revisar isolamento por household, sessões e cookies, validação, rate limiting, segredos, dependências, logs, backups, TLS, migrations e cobertura dos fluxos críticos. Não registrar dados pessoais, tokens ou valores financeiros em logs.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
