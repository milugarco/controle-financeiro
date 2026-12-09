# Modelo de dados inicial

Este é o contrato conceitual para revisar na Fase 0, não uma migration. O schema final deve ser validado com a versão Prisma selecionada e implementado por migrations versionadas. IDs UUID; valores monetários `Decimal`; datas financeiras `DATE`; timestamps de auditoria UTC.

## Entidades

| Entidade | Responsabilidade e restrições principais |
|---|---|
| User | Identidade de autenticação; email normalizado único. Credenciais/sessões mantidas conforme schema do provedor. |
| Household | Núcleo compartilhado; nome e timestamps. |
| HouseholdMember | Associação User–Household, papel mínimo e estado. `userId` único para limitar um núcleo por usuário; `@@unique([householdId,userId])`; limite de duas associações precisa de transação/constraint adicional, não pode ser garantido por índice simples. |
| Category | Categoria pertencente ao household, tipo `INCOME` ou `EXPENSE`, nome e estado ativo. Unicidade do nome normalizado por household/tipo; categorias referenciadas não são apagadas, apenas desativadas. |
| Transaction | Lançamento efetivo: household, descrição, `Decimal(14,2)`, tipo, data civil, observações, category, `createdBy`, timestamps e opcional `occurrenceId` único. |
| Recurrence | Configuração: household, descrição, valor padrão `Decimal(14,2)`, tipo, categoria, data inicial/final, próxima data, frequência (`DAILY`, `WEEKLY`, `MONTHLY`, `CUSTOM`), intervalo em dias para CUSTOM, ativa/pausada/encerrada, âncora de dia mensal e timestamps. |
| RecurrenceOccurrence | Ocorrência individual: recurrence, data programada, estado (`PENDING`, `CONFIRMED`, `SKIPPED`), valor sugerido/efetivo `Decimal(14,2)`, timestamps e autor da confirmação. Unique `(recurrenceId, scheduledDate)`. |
| Invitation (proposta) | Token de convite armazenado como hash, household, email alvo opcional, expiração, uso e criador; único e de uso único. |

## Integridade e isolamento

- Transações carregam `householdId`; consultas/mutações sempre filtram por ele, derivado da sessão no servidor.
- Usar FKs compostas onde suportadas pelo desenho Prisma para impedir combinar categoria/membro/recorrência de outro household. Por exemplo, categoria expõe unicidade `(householdId,id)` e transação referencia `(householdId,categoryId)`; recorrência/ocorrência seguem mesma estratégia. Validar ergonomia do schema Prisma na implementação.
- `createdBy` deve ser membro do mesmo household. A checagem de membership ocorre na aplicação em todas as mutações; FK composta pode reforçá-la.
- Transação gerada por ocorrência tem `occurrenceId` único e a confirmação cria/atualiza ambos numa única transação. Isso impede duplicidade mesmo em retry concorrente.
- Evitar hard delete de movimentações confirmadas; corrigir por edição auditável inicialmente, e avaliar trilha de auditoria formal antes de produção. Nunca excluir histórico ao editar/encerrar recorrência.
- Valores positivos em armazenamento; o campo `type` determina o sinal na agregação. Currency fixa BRL nesta primeira versão, documentada no domínio; considerar coluna currency só se houver requisito multi-moeda.

## Índices iniciais

- `HouseholdMember(userId)` unique e `(householdId,userId)` unique.
- `Category(householdId,type,isActive)` e unique no nome normalizado dentro do household/tipo.
- `Transaction(householdId,occurredOn desc)`, `(householdId,categoryId,occurredOn)`, `(householdId,type,occurredOn)`; índices devem ser refinados com consultas observadas.
- `Recurrence(householdId,status,nextDueDate)` para fila de próximas ocorrências.
- `RecurrenceOccurrence(recurrenceId,scheduledDate)` unique e `(householdId,status,scheduledDate)` para agenda/dashboard.
- FKs com política explícita de exclusão; household e registros financeiros não devem cascade-delete de modo acidental.

## Regras temporais e idempotência

Datas do negócio em `DATE`, sem meia-noite UTC. A ocorrência mensal mantém a âncora original e ajusta para último dia do mês curto; a próxima data é calculada da âncora, evitando deriva. Ocorrência idempotente por `(recurrenceId, scheduledDate)`; gerador pode executar mais de uma vez em paralelo. Horizonte de pré-geração é uma configuração operacional, não semântica financeira.

## Semântica de saldo

Somente `Transaction` conta no saldo. Pendentes e ignoradas não contam. Total do intervalo = receitas confirmadas menos despesas confirmadas no intervalo. Saldo acumulado = saldo de abertura (proposto como zero) mais todas as transações confirmadas até o limite superior. Ocorrência confirmada e sua transação são representações ligadas do mesmo evento e jamais devem ser somadas em separado.

## Questões para implementação

- Validar `Decimal(14,2)` como limite de domínio antes da migration; rejeitar valores fora do alcance no servidor.
- Definir estratégia de `updatedAt`/autor para edição de lançamentos e se é necessária tabela de auditoria imutável.
- Validar FKs compostas e constraint do máximo de dois membros; se necessário usar transação serializável/lock ou trigger/migração SQL cuidadosamente documentada.
- Revisar índices com `EXPLAIN` após consultas reais e antes de release.
# Phase 3 recurrence invariants

`Recurrence` describes the schedule and `RecurrenceOccurrence` stores civil-date forecasts. The recurrence row is locked during generation; the unique `(recurrenceId, scheduledDate)` key and transactional pointer advance make generation repeatable. The optional monthly anchor retains the original day across short months.

Only a confirmed occurrence creates a `Transaction`. Its confirmation fields, transaction, and occurrence link are written atomically. `Transaction.occurrenceId` is unique. Skipped occurrences remain in history and are never converted into transactions. Database checks require positive suggested/default amounts, valid end dates and intervals, and complete confirmation metadata.
