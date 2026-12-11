# Estratégia de testes

## Processo

Para regras complexas e críticas seguir TDD: teste primeiro, executar para observar falha esperada, implementar o mínimo, executar, refatorar e rodar novamente. Não usar mock para substituir testes que precisam validar constraints, Decimal, transações ou isolamento PostgreSQL.

## Camadas

- **Vitest unitário:** regras de domínio sem banco: sinal/saldo, validação, agenda diária/semanal/mensal/personalizada, fim de mês e ano bissexto, seleção do último valor confirmado.
- **Integração PostgreSQL:** migrations, FKs, unicidades, Decimal, confirmação idempotente concorrente, membership/escopo e agregações. Configure `TEST_DATABASE_URL` para um banco de teste dedicado; o setup não usa `DATABASE_URL` como fallback. Nunca use credenciais de produção.
- **Playwright E2E:** duas contas no mesmo household veem dados compartilhados e atribuição do criador; usuários de households distintos não leem/alteram um ao outro; signup/convite, login/logout, lançamento e confirmação de recorrência.
- **Fechamento mensal:** saldo positivo, negativo e zero; idempotência por núcleo/mês; bloqueio de edição retroativa; conflito com recorrências pendentes/não geradas; transporte atômico para o mês seguinte.
- **Auditoria:** autoria e snapshots antes/depois junto à mutação; falha de persistência sem alteração parcial; filtros de período e paginação; usuário sem papel `OWNER` e outro núcleo não acessam os eventos.
- **Dashboard:** paginação de cinco movimentações, ordenação estável e escopo de núcleo nas páginas seguintes.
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
- Fechamento concorrente ou repetido sem duplicar lançamento de transporte; saldo negativo transportado como despesa.
- Audit logs sem observações livres ou credenciais; alterações da trilha não disponíveis por fluxo da aplicação.

## Dados de teste

Fixtures sintéticas, sem dados financeiros reais. Credenciais de teste isoladas. E2E deve verificar respostas e efeitos persistidos, não apenas estado visual. Registrar evidência do resultado na conclusão de cada fase.

Os testes de integração e E2E exigem `TEST_DATABASE_URL` apontando para banco descartável. A trilha de auditoria já possui cobertura de domínio e integração no repositório; a execução dos testes de integração da auditoria ainda está pendente de acesso ao banco de teste isolado.
