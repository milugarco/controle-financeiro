# Banco de dados

O contrato implementado está em [`prisma/schema.prisma`](../prisma/schema.prisma). O PostgreSQL é a fonte de verdade; alterações de esquema são migrations versionadas em `prisma/migrations`.

## Entidades

| Entidade | Dados e garantias |
| --- | --- |
| `User`, `Session`, `Account`, `Verification`, `RateLimit` | Identidade e armazenamento Better Auth. Sessões ficam no PostgreSQL. `Session` possui os campos de sessão previstos pelo provedor. |
| `Household`, `HouseholdMember` | Núcleo financeiro e associação de usuário. Cada usuário possui no máximo uma associação; o papel é `OWNER` ou `MEMBER`. |
| `Invitation` | Convite de uso único. O token é armazenado como hash e possui estado, expiração, data de aceite e autor. |
| `Category` | Categoria do núcleo, tipo, nome normalizado e estado ativo. Categorias do sistema dão suporte ao saldo transportado. |
| `Transaction` | Movimentação efetiva: descrição, tipo, `Decimal(14,2)`, data civil, categoria e autor. Estorno é marcado com autor, instante e motivo; o registro não é excluído. Pode referenciar uma ocorrência recorrente ou fechamento mensal. |
| `Recurrence` | Regra recorrente com valor padrão decimal, tipo, categoria, datas civis, frequência, âncora mensal e estado. |
| `RecurrenceOccurrence` | Instância programada com data, estado e valores sugerido/confirmado. A combinação recorrência/data é única. |
| `MonthClose` | Fechamento único por núcleo e mês, saldo decimal, autor e instante. Pode referenciar a movimentação automática de transporte. |
| `AuditLog` | Evento do núcleo com ação, módulo, entidade, autor, instante e snapshots JSON opcionais antes/depois. |

## Invariantes financeiras

- Valores persistidos são positivos e `Decimal`; o tipo indica receita ou despesa. Conversões para texto preservam duas casas decimais.
- Datas financeiras usam PostgreSQL `DATE` e representam dias civis. Timestamps de autoria e auditoria são `TIMESTAMPTZ`.
- Movimentações pertencem a um núcleo e uma categoria do mesmo núcleo. Consultas e comandos recebem o núcleo derivado da sessão no servidor.
- Confirmação de uma ocorrência, criação da movimentação e atualização da ocorrência acontecem na mesma transação. `occurrenceId` é único.
- Geração recorrente usa lock, chave única por data e inserção repetível, protegendo contra retries e concorrência.
- Estorno preserva a movimentação e armazena o autor, o instante e o motivo.
- Fechamento mensal é único por `(householdId, closedMonth)`, só fecha meses anteriores ao atual e bloqueia mutações retroativas. Saldo positivo cria receita automática no primeiro dia do mês seguinte; saldo negativo cria despesa pelo valor absoluto; saldo zero não cria movimentação.
- Fechamento e movimentação transportada são gravados atomicamente. Meses com recorrências pendentes ou ainda não geradas não podem ser fechados.

## Trilha de auditoria

`AuditLog` é escopado por `householdId`; cada registro referencia o autor por `actorId`. O acesso à tela `/history` é validado no servidor e exclusivo ao papel `OWNER`. A tela consulta o mês atual por padrão, aceita navegação mensal e intervalo de datas e limita cada página de consulta.

As ações persistidas cobrem criação/edição/estorno de movimentações, criação/edição/ativação de categorias, edição e transições de recorrências, confirmação/ignorar de ocorrências e fechamento mensal. Os snapshots monetários são strings decimais e não incluem observações livres. As ações de escrita são inseridas junto à transação de domínio.

Login e sessões não são registrados como eventos de auditoria. A migration `20261211170000_remove_login_audit` apaga eventos antigos do módulo `AUTHENTICATION` e remove `LOGIN_SUCCEEDED` do enum.

As relações de núcleo e autor usam `RESTRICT` para evitar que uma exclusão apague o histórico relacionado. A aplicação só oferece inserção e leitura dos eventos; não há fluxo de edição da trilha.

## Índices e restrições principais

- Categoria: unicidade de nome normalizado por núcleo e tipo; índice por núcleo, tipo e estado ativo.
- Movimentação: índices por núcleo/data, núcleo/tipo/data e núcleo/categoria/data.
- Recorrência: índice por núcleo/estado/próxima data.
- Ocorrência: unicidade por recorrência/data programada e índices para agenda/estado.
- Fechamento: unicidade por núcleo/mês e índice por núcleo/instante.
- Auditoria: paginação por núcleo/instante/ID e consulta por núcleo/autor/instante.
- Convite: hash de token único e índice por núcleo/estado/expiração.

## Migrations

As migrations são aplicadas em ordem cronológica com `npm run db:deploy`. O conjunto atual cobre fundação, ledger e estorno, invariantes de recorrência, deploy, fechamento mensal, auditoria e remoção de eventos de login. Para desenvolvimento de esquema, use `npm run db:migrate`; não substitua migrations por `prisma db push` em produção.
