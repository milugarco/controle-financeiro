# ADR 0008: Fechamento mensal, identidade visual e tema

## Estado

Aceita.

## Contexto

O dashboard precisa oferecer tema escuro e uma identidade visual consistente. Também é necessário transportar o resultado líquido de um mês concluído, evitando alterações retroativas e lançamentos duplicados.

Após a adoção inicial dos temas, a interface pública, autenticação e dashboard receberam uma identidade retrofuturista minimalista. A evolução precisava preservar legibilidade financeira e uso em telas pequenas.

## Decisões

- O tema claro/escuro fica disponível globalmente, segue a preferência do sistema na primeira visita e persiste a escolha no armazenamento local do navegador.
- A identidade usa violeta como cor principal, com ciano e magenta pontuais; fundos, superfícies e bordas têm tokens CSS próprios para os temas claro e escuro.
- A marca usa um símbolo vetorial próprio, sem dependência de imagem externa. A landing page apresenta uma prévia animada e respeita a preferência por movimento reduzido.
- O dashboard concentra resumo e atalhos: o mês é selecionado junto ao título, as ações ficam em um menu flutuante e a criação de movimentações/categorias usa modais. O convite do núcleo permanece fora desse menu.
- A atividade recente carrega cinco itens por página em uma área rolável, com paginação incremental.
- Somente meses civis anteriores ao mês atual podem ser fechados.
- O fechamento calcula receitas menos despesas confirmadas e não estornadas com Decimal e cria um registro único por household e mês.
- Saldo positivo gera receita do sistema; saldo negativo gera despesa pelo valor absoluto; saldo zero não gera lançamento.
- A movimentação de transporte é criada no primeiro dia do mês seguinte dentro da mesma transação de banco que grava o fechamento.
- O fechamento espera ocorrências recorrentes pendentes ou ainda não geradas para aquele mês.
- O bloqueio de escrita no household coordena fechamento com criação, edição, estorno e confirmação/ignorar de recorrências. Períodos fechados ficam imutáveis.

## Consequências

O histórico preserva o saldo transportado como movimentação identificada pelo sistema. O dashboard e filtros passam a usar tokens de cor para suportar ambos os temas. A migração adiciona `MonthClose`, marcador de categoria de sistema e referência única da movimentação de transporte.

## Alternativas consideradas

- Fechar meses automaticamente: descartado para evitar decisões financeiras sem confirmação do casal.
- Permitir edição após fechamento: descartado porque exigiria recalcular fechamentos posteriores e auditar toda a cadeia.
- Representar déficit como saldo negativo de uma receita: descartado; o déficit será uma despesa explícita no mês seguinte.
