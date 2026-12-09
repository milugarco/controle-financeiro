# ADR 0002: Household e livro de movimentações confirmadas

- Estado: Proposto
- Data: 2026-12-08

## Contexto

Duas pessoas compartilham operações; ocorrências programadas variam de valor e não devem ser contadas até confirmação.

## Decisão

Modelar associação explícita `HouseholdMember`. Cada transação e recorrência tem household; toda operação deriva membership da sessão e aplica escopo no servidor. Lançamentos confirmados compõem o saldo; ocorrência pendente/ignorada é apenas previsão. Datas financeiras são dias civis e valores são Decimal.

## Consequências

O banco pode reforçar relações por FKs compostas e constraints únicas. Confirmação liga ocorrência e transação numa operação atômica. Saldo e histórico são reproduzíveis a partir das transações confirmadas.
