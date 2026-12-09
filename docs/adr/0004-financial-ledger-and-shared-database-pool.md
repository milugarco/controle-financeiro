# ADR 0004: Estorno financeiro e pool PostgreSQL compartilhado

## Contexto

Movimentações financeiras precisam preservar autoria e histórico. Além disso, Prisma e Better Auth mantinham conexões PostgreSQL separadas, elevando o consumo de conexões.

## Decisão

- Estornar uma movimentação registra `voidedAt`, `voidedById` e `voidReason`; o registro original não é apagado nem tem seu valor alterado.
- Edição e estorno aceitam somente movimentações ativas pertencentes ao household autenticado.
- Categorias podem ser desativadas sem remover sua associação com movimentações existentes.
- Prisma e Better Auth reutilizam o mesmo `pg.Pool` por processo. O Prisma não encerra o pool externo.
- O histórico mostra movimentações ativas por padrão, pode incluir estornadas e busca no máximo 51 itens para montar páginas de 50.

## Consequências

O histórico preserva autoria e motivo do estorno. Um índice parcial auxilia a listagem de movimentações ativas por household e data. O pool compartilhado evita conexões duplicadas em hot reload. A latência das rotas ainda depende do RTT do provedor PostgreSQL e do custo de compilação no modo de desenvolvimento.
