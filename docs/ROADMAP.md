# Roadmap e acompanhamento

## Estado

**Fase 0 — em revisão.** Documentação preparada; nenhuma funcionalidade implementada. Próxima transição: aprovação explícita do usuário para iniciar Fase 1.

## Fase 0 — Planejamento e arquitetura

- [x] Analisar requisitos.
- [x] Propor arquitetura e responsabilidades.
- [x] Propor schema e regras financeiras.
- [x] Propor autenticação, segurança e testes.
- [x] Documentar UX, riscos e decisões em ADRs.
- [x] Revisão/aprovação do usuário.

**Aceite:** decisões e riscos visíveis nos documentos; usuário revisa resumo antes de implementação.

## Fase 1 — Fundação

Next.js App Router, TypeScript strict, Tailwind/shadcn, Prisma/PostgreSQL, migrations, autenticação, layout e household compartilhado. Configurar validação, testes e deploy local.

**Aceite:** aplicação executa localmente; duas contas no mesmo núcleo compartilham acesso; núcleos diferentes isolados por testes; cadastro, convite e sessão protegidos.

## Fase 2 — Movimentações e categorias

CRUD de categorias e lançamentos, histórico, busca e filtros.

**Aceite:** validações e autorização servidor, Decimal correto, histórico consistente e testes de integração/E2E.

## Fase 3 — Recorrências

Programações e ocorrências, frequências, geração repetível, valor variável/sugerido, confirmar/pular/pausar/encerrar.

**Aceite:** ocorrências e transações únicas sob retries/concorrência; histórico preservado; casos de calendário cobertos.

## Fase 4 — Dashboard

Indicadores, gráficos, filtros e histórico recente com interface responsiva.

**Aceite:** agregações conferem com dados-base e pendências não entram no saldo.

## Fase 5 — Segurança e qualidade

Auditoria de permissões, E2E, regressão, performance de consultas e revisão de UX mobile.

**Aceite:** sem falha crítica conhecida; cobertura dos fluxos críticos e autorização em todos os casos de uso.

## Fase 6 — Deploy

Configurar Vercel, PostgreSQL, secrets, pooling, migrations de produção e smoke checks.

**Aceite:** aplicação publicada; `prisma migrate deploy`, TLS, backup/restauração e smoke test validados.

## Dependências anteriores à implementação

- Aprovação deste planejamento.
- Selecionar provedor PostgreSQL com pooling e TLS compatíveis com Vercel.
- Configurar email/domínio de envio e recuperação de senha.
- Decidir política de convite do segundo membro e saldo de abertura.
- Fixar versões suportadas e revisar opções atuais do provedor de autenticação.
