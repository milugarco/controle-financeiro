# Estratégia de testes

## Processo

Para regras complexas e críticas seguir TDD: teste primeiro, executar para observar falha esperada, implementar o mínimo, executar, refatorar e rodar novamente. Não usar mock para substituir testes que precisam validar constraints, Decimal, transações ou isolamento PostgreSQL.

## Camadas

- **Vitest unitário:** regras de domínio sem banco: sinal/saldo, validação, agenda diária/semanal/mensal/personalizada, fim de mês e ano bissexto, seleção do último valor confirmado.
- **Integração PostgreSQL:** migrations, FKs, unicidades, Decimal, confirmação idempotente concorrente, membership/escopo e agregações. Configure `TEST_DATABASE_URL` para um banco de teste dedicado; o setup não usa `DATABASE_URL` como fallback. Nunca use credenciais de produção.
- **Playwright E2E:** duas contas no mesmo household veem dados compartilhados e atribuição do criador; usuários de households distintos não leem/alteram um ao outro; signup/convite, login/logout, lançamento e confirmação de recorrência.
- **Build/lint/typecheck:** gates automatizados de CI e deploy, definidos na Fase 1.

## Casos financeiros prioritários

- Receitas/despesas no intervalo e limites de datas; saldo acumulado; pendentes fora do cálculo.
- Decimal sem erros de ponto flutuante e persistência/serialização monetária.
- Criar/editar/estornar lançamento e conferir autoria e motivo.
- Recorrências em todas as frequências, data final, pausada/encerrada, fim de mês e ano bissexto.
- Valor variável por ocorrência, sugestão do último valor efetivamente confirmado e preservação de histórico.
- Repetir geração/confirmar concorrente: uma ocorrência e uma única transação.
- Membership ausente, ID de outro household, categoria inativa/de outro household e convite já usado/expirado.
- Falhas intermediárias de transação sem estado parcial.

## Dados de teste

Fixtures sintéticas, sem dados financeiros reais. Credenciais de teste isoladas. E2E deve verificar respostas e efeitos persistidos, não apenas estado visual. Registrar evidência do resultado na conclusão de cada fase.
