# Arquitetura implementada

## Visão geral

Aplicação web Next.js 16 App Router, TypeScript strict e React 19. O PostgreSQL é a fonte de verdade, Prisma 7 acessa o banco e Better Auth gerencia cadastro, email, sessões e recuperação de senha. A Vercel é o destino previsto para hospedagem.

O navegador é não confiável. Páginas privadas e Server Actions obtêm a sessão no servidor, derivam o núcleo por `HouseholdMember` e aplicam validação e escopo de núcleo antes de chamar os serviços de aplicação. IDs do cliente selecionam recursos, mas nunca autorizam o acesso.

## Módulos e responsabilidades

```text
src/
  app/                         # rotas, layouts e metadata do Next.js
  components/                  # componentes compartilhados, incluindo tema
  lib/                         # auth, env, email, pool PostgreSQL e Prisma
  modules/
    auth/                      # formulários de autenticação
    households/                # associação, criação e convites
    transactions/              # categorias, ledger e períodos bloqueados
    recurrences/               # calendário, regras e ocorrências
    dashboard/                 # agregações, fechamento e apresentação
    audit/                     # consultas e apresentação de auditoria
prisma/                        # schema PostgreSQL e migrations
tests/{unit,integration,e2e}/
docs/adr/
```

As regras de domínio e coordenação de operações ficam em módulos de aplicação/domínio. Server Actions são adaptadores de entrada; não consultam Prisma diretamente. Consultas são escopadas no servidor e operações dependentes usam transações Prisma.

## Ledger e datas

- Valores monetários usam `Prisma.Decimal` e `Decimal(14,2)` no PostgreSQL; nunca `float`.
- Movimentações e datas de recorrência usam datas civis (`DATE`). Timestamps técnicos são instantes UTC.
- A movimentação é a fonte contabilizada. Ocorrências pendentes ou ignoradas não entram no saldo.
- Uma confirmação recorrente liga a ocorrência à única transação correspondente. Locks e constraints tornam geração e confirmação seguras contra repetição concorrente.
- Estorno preserva o registro original, autor, instante e motivo.
- O fechamento mensal usa lock do núcleo, é único por núcleo/mês e atômico. O saldo positivo é transportado como receita; o negativo como despesa. O transporte é associado a `MonthClose` e o período fechado não aceita alteração.

## Autenticação, núcleos e email

Better Auth persiste usuários, sessões, contas, verificações e rate limits no PostgreSQL. Cookies de sessão seguem os padrões do Better Auth e ficam seguros em produção. O núcleo ativo é obtido pelo usuário autenticado; associação e papel são validados no servidor.

Emails de confirmação e recuperação usam SMTP configurado por ambiente. Produção requer URL HTTPS, PostgreSQL com TLS e configuração SMTP completa. Segredos ficam em variáveis de ambiente e não em arquivos versionados.

## Auditoria

`AuditLog` guarda ações financeiras e operacionais relevantes com núcleo, autor, módulo, tipo de ação, instante e snapshots opcionais antes/depois. Movimentações, categorias, recorrências e fechamento gravam eventos junto à mutação de domínio. O módulo `/history` filtra período no servidor e só permite leitura ao papel `OWNER`.

Os snapshots guardam valores monetários como strings decimais e não copiam observações livres. Login e sessões não são registrados na auditoria. Uma migration remove entradas de login anteriores e retira essa ação do enum. Eventos não possuem fluxo de edição na aplicação e as FKs `RESTRICT` protegem sua retenção.

## Experiência visual

Interface em pt-BR, mobile-first e com tema claro/escuro persistente. A marca usa identidade retrofuturista violeta com detalhes ciano e magenta. O dashboard concentra resumo mensal, gráfico e atividade; a mudança de mês usa o seletor junto ao título. Ações frequentes ficam no menu flutuante, enquanto a criação abre modais. Movimentações recentes carregam cinco itens de início e paginam em uma área rolável conforme a pessoa avança.

Preferência por movimento reduzido é respeitada em animações. Foco visível, navegação por teclado e textos acessíveis são considerados nos controles interativos.

## Migrations e operação

`prisma/migrations` registra a evolução do schema. Use `npm run db:migrate` em desenvolvimento e `npm run db:deploy` para aplicar migrations versionadas em ambientes publicados. Não use `prisma db push` em produção. Configure pooling para serverless e mantenha `TEST_DATABASE_URL` apontando para um banco descartável separado.

As decisões de domínio e segurança estão registradas em [`docs/adr/`](adr/).
