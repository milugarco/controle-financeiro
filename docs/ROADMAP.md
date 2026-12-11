# Roadmap e acompanhamento

## Estado

**Fase 4 concluida em 2026-12-09.** Fases 0 a 4 foram aprovadas pelo usuario. A Fase 5 esta em andamento; os gates de integracao e auditoria de dependencias ainda dependem de ambiente adequado.

## Fase 0 - Planejamento e arquitetura

- [x] Analisar requisitos.
- [x] Propor arquitetura e responsabilidades.
- [x] Definir schema, regras financeiras, autenticacao, seguranca e testes.
- [x] Registrar UX, riscos e decisoes em ADRs.
- [x] Aprovacao do usuario em 2026-12-08.

**Aceite:** concluida e aprovada.

## Fase 1 - Fundacao

Next.js App Router, TypeScript strict, Tailwind, Prisma/PostgreSQL, migrations, autenticacao e household compartilhado.

- [x] Configuracao Next.js 16.5.1, TypeScript strict e Tailwind.
- [x] Schema Prisma 7, migrations iniciais e conexao PostgreSQL com TLS.
- [x] Better Auth com sessoes PostgreSQL, confirmacao de email e recuperacao de senha.
- [x] Criacao de household e convite de uso unico com lock transacional.
- [x] Login, cadastro, confirmacao e reenvio de email integrados ao front e backend.
- [x] Setup, dashboard inicial, testes unitarios, integracao e E2E.
- [x] Aprovada e testada manualmente pelo usuario em 2026-12-09.

## Fase 2 - Movimentacoes e categorias

- [x] CRUD de categorias por household; desativacao preserva referencias existentes.
- [x] Criacao/edicao de receitas e despesas com Decimal e datas civis.
- [x] Historico com busca, filtros e paginacao de 50 itens.
- [x] Estorno auditavel com autor, instante e motivo; sem exclusao financeira.
- [x] Autorizacao no servidor e isolamento por household.
- [x] Testes unitarios, integracao PostgreSQL e E2E.
- [x] Aprovada e testada manualmente pelo usuario em 2026-12-09.

**Aceite:** validacoes/autorizacao no servidor, valores Decimal, historico consistente e testes aprovados.

## Fase 3 - Recorrencias - concluida em 2026-12-09

- [x] Criar recorrencias diarias, semanais, mensais e por intervalo de dias.
- [x] Preservar ancora mensal e ajustar ao ultimo dia dos meses curtos.
- [x] Gerar ocorrencias repetivelmente com lock de linha, horizonte limitado e chave unica por data.
- [x] Confirmar com valor sugerido ou variavel; criacao da transacao e confirmacao atomicas.
- [x] Ignorar ocorrencias sem criar transacao; pausar, retomar e encerrar programacoes.
- [x] Editar programacoes sem remover o historico de ocorrencias confirmadas/ignoradas.
- [x] Preservar historico confirmado e ignorado.
- [x] Aplicar constraints e indice da agenda na migration PostgreSQL.
- [x] Testes unitarios de calendario, integracao de retry/concorrencia e E2E do fluxo.

**Aceite:** ocorrencias e transacoes unicas sob retries/concorrencia; historico preservado; casos de calendario cobertos. Testes unitarios (13), integracao PostgreSQL (11) e E2E (8) aprovados; build, lint e typecheck aprovados.

## Fase 4 - Dashboard

- [x] Indicadores mensais de receitas, despesas e resultado liquido.
- [x] Filtro por mes com limites de datas civis e navegacao entre meses.
- [x] Grafico semanal de entradas e saidas, responsivo e acessivel.
- [x] Movimentacoes recentes carregadas em paginas de cinco, com rolagem infinita em uma area propria.
- [x] Agregacao PostgreSQL escopada ao household e calculada com Decimal.
- [x] Ocorrencias pendentes/ignoradas e lancamentos estornados excluidos dos totais.
- [x] Testes unitarios de aritmetica Decimal/buckets e integracao PostgreSQL comparando os agregados com dados-base.
- [x] Build, typecheck e lint aprovados.

**Aceite:** agregacoes conferem com dados-base e ocorrencias pendentes/ignoradas nao entram no resultado. Validado por testes de dominio e integracao PostgreSQL.

## Fase 5 - Seguranca e qualidade (em andamento)

- [x] Revisar escopo por household nos casos de uso, sessao e autorizacao nas Server Actions.
- [x] Adicionar CSP e revisar cabecalhos de seguranca; CSP atual ainda permite scripts e estilos inline por compatibilidade com a renderizacao.
- [x] Persistir rate limits de login, cadastro, recuperacao e reenvio de confirmacao em producao.
- [x] Exigir HTTPS, TLS PostgreSQL e SMTP completo em producao.
- [x] Corrigir textos corrompidos e revisar navegacao mobile, foco visivel, alvos de toque e filtros em telas estreitas.
- [x] Concentrar atalhos no dashboard e criar movimentacoes/categorias em modais sem trocar de pagina.
- [x] Adicionar tema claro/escuro persistente, simbolo vetorial da marca e tokens visuais para todas as telas.
- [x] Aplicar identidade visual retrofuturista violeta a landing page, autenticacao e dashboard; menu flutuante de acoes e seletor mensal no dashboard.
- [x] Adicionar fechamento mensal atomico e idempotente; saldo positivo vira receita e saldo negativo vira despesa no mes seguinte.
- [x] Bloquear alteracoes em periodos fechados e impedir fechamento com recorrencias pendentes ou ainda nao geradas.
- [x] Cobrir regras financeiras de fechamento com testes unitarios e cenarios de integracao PostgreSQL.
- [x] Typecheck, lint e testes unitarios: 15 testes aprovados. Build de producao aprovado com variaveis HTTPS/SMTP de verificacao.
- [x] Reexecutar integracao PostgreSQL com TEST_DATABASE_URL isolada. A tentativa com DATABASE_URL atual retornou EACCES ao gravar registros.
- [x] Executar E2E apos liberar o banco de testes.
- [x] Medir latencia das consultas e rotas com o banco de teste, separando tempo de desenvolvimento/build do tempo de producao.
- [x] Executar auditoria npm quando o registry estiver acessivel.
- [x] Implementar historico de auditoria por nucleo para operacoes financeiras, categorias, recorrencias e fechamento mensal; leitura exclusiva do dono.
- [x] Registrar autor, acao, modulo, instante e snapshots antes/depois; login e sessoes nao sao eventos de auditoria.
- [x] Adicionar migration que remove eventos de login salvos e retira essa acao do enum.
- [ ] Executar os testes de integracao da auditoria com `TEST_DATABASE_URL` isolada.

**Aceite:** sem falha critica conhecida; testes de integracao e E2E aprovados para fluxos criticos e autorizacao; dependencias auditadas. A fase nao deve ser marcada concluida antes desses itens.

## Fase 6 - Deploy

Configurar Vercel, PostgreSQL, secrets, pooling, migrations de producao e smoke checks.

**Aceite:** aplicacao publicada; migrations, TLS, backup/restauracao e smoke test validados.

## Dependencias pendentes antes de producao

- Confirmar PostgreSQL gerenciado com TLS/pooling adequados ao ambiente de deploy.
- Validar confirmacao e recuperacao de senha por SMTP com destinatario real.
- Configurar e exercitar backups/restauracao e definir RPO/RTO.
- Completar auditoria de dependencias e validar rate limiting em multiplas instancias.
