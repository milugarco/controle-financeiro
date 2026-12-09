# Arquitetura proposta

## Escopo e contexto

Aplicação web responsiva para duas pessoas compartilharem um núcleo financeiro. Um único projeto Next.js implantado na Vercel atende à escala prevista e reduz operação distribuída. PostgreSQL é a fonte de verdade. O navegador é não confiável; autorização e validação acontecem no servidor.

## Camadas

- **Presentation:** páginas/layouts App Router e componentes React; formulários com React Hook Form/Zod. Sem acesso direto ao banco.
- **Application:** casos de uso, autorização contextual, coordenação transacional e políticas de entrada/saída.
- **Domain:** entidades e regras puras de saldo, ciclo de vida de ocorrência, datas de recorrência e valores.
- **Infrastructure:** Prisma, repositórios, adaptador de autenticação, email, rate limiting e integrações.

Server Actions ou Route Handlers finos são portas de entrada, não locais para regras financeiras. Validam payload com Zod, resolvem a sessão, derivam o household no servidor e invocam casos de uso. A escolha entre Actions e Route Handlers será feita por fluxo na Fase 1; evitar duplicar endpoints para a mesma operação.

## Módulos e estrutura planejada

```text
src/
  app/                         # rotas, layouts, handlers de borda
  modules/
    auth/{domain,application,infrastructure,presentation}/
    households/{domain,application,infrastructure,presentation}/
    transactions/{domain,application,infrastructure,presentation}/
    recurrences/{domain,application,infrastructure,presentation}/
    categories/{domain,application,infrastructure,presentation}/
    dashboard/{domain,application,infrastructure,presentation}/
  shared/                      # validação, tipos utilitários e componentes comuns
prisma/                        # schema e migrations versionadas
tests/{unit,integration,e2e}/
docs/adr/
```

Manter módulos coesos; não criar abstrações genéricas sem necessidade demonstrada.

## Direção de UX

Interface mobile-first em pt-BR, moeda BRL e datas `DD/MM/AAAA`. No celular, navegação inferior para Início, Movimentações, Programadas e Categorias, com ação destacada para novo lançamento; no desktop, sidebar e conteúdo principal. Formulários curtos e estados claros de carregamento, erro e vazio. Distinguir visualmente realizado e pendente sem depender apenas de cor. O dashboard prioriza saldo, receitas, despesas e próximas movimentações; gráficos complementam os indicadores.

## Contratos essenciais

- Toda consulta ou alteração privada obtém `userId` da sessão validada e deriva a associação ativa ao household no servidor.
- IDs enviados pelo cliente selecionam recursos, mas nunca conferem autoridade. Toda leitura e mutação também filtra/valida o household.
- Toda transação confirmada pertence ao household, registra o usuário criador e uma categoria válida do mesmo household.
- Uma ocorrência pertence a uma recorrência e possui chave única por recorrência/data programada.
- Confirmação de ocorrência, criação da movimentação contabilizada e transição de estado ocorrem atomicamente.

## Semântica financeira

Valores são `Decimal` (PostgreSQL `DECIMAL`, precisão e escala definidas explicitamente), nunca float/double. Receita/despesa é sinalizada por tipo e agregada como valor positivo/negativo na leitura. Movimentação confirmada é contabilizada na data financeira; ocorrências pendentes ou ignoradas não alteram saldo. “Saldo do período” significa receitas confirmadas menos despesas confirmadas no intervalo. “Saldo acumulado” significa saldo de abertura configurado (inicialmente zero, sujeito à decisão de produto) mais todos os lançamentos confirmados até o fim do período. Ajustes retroativos recalculam agregações a partir da fonte de verdade.

Datas de movimentação/vencimento são dias civis (PostgreSQL `DATE`), não timestamps convertidos entre fusos. Auditoria (`createdAt`, `updatedAt`) é instante UTC. Recorrência mensal ancorada na data originalmente escolhida: se o dia não existir em um mês, ocorre no último dia daquele mês, e a âncora não deriva do dia ajustado.

## Recorrências

Separar regra (Recurrence), ocorrência (RecurrenceOccurrence) e transação confirmada (Transaction). Uma ocorrência guarda a data programada, status e valor sugerido editável; confirmar preserva seu valor efetivo e cria uma única transação ligada a ela. O valor sugerido para nova ocorrência é o valor da ocorrência mais recente efetivamente confirmada; se não houver, usar o valor padrão da programação. Alterar sugestão não altera ocorrências anteriores nem a programação implicitamente.

Geração limitada a um horizonte configurado pode ocorrer sob demanda e/ou por cron Vercel. O processo deve ser repetível: constraint única no banco e operação de inserção segura contra concorrência; cron não é garantia de execução exatamente uma vez. Sem timers locais ou estado em memória como fonte de verdade.

## Autenticação — decisão proposta

Adotar **Better Auth com email/senha, persistência PostgreSQL via Prisma, sessões persistidas e integração Next.js**, condicionado à verificação de maturidade, compatibilidade e manutenção na Fase 1. A documentação oficial descreve email/senha e adaptador Prisma; Auth.js Credentials foi comparado, mas sua documentação informa que Credentials não persiste usuários por padrão e exige gerir a lógica de credenciais. Isso torna Better Auth o encaixe inicial mais direto, sem dispensar revisão de segurança.

Habilitar verificação de email e recuperação por token de uso único com expiração; serviço de email e domínio ainda precisam ser definidos. Cookies de sessão HttpOnly, Secure em produção e SameSite apropriado. Limitar tentativas. Hash de senha gerido pela biblioteca com configuração atual recomendada. Middleware pode melhorar navegação, mas não substitui autorização dentro de cada caso de uso. Cadastro de novo núcleo e convite do segundo membro exigem fluxo de convite de uso único e controle de concorrência para limite inicial de dois membros.

Referências consultadas: [Better Auth — database](https://better-auth.com/docs/concepts/database), [Better Auth — Prisma/Next.js (Prisma)](https://www.prisma.io/docs/guides/authentication/better-auth/nextjs), [Auth.js — Credentials](https://authjs.dev/getting-started/authentication/credentials).

## Decisões e questões para confirmar antes da Fase 1

1. A Fase 1 modela `HouseholdMember` desde o início, embora cada pessoa só possa pertencer a um household e cada household aceite no máximo duas pessoas.
2. Saldo inicial é zero; não há importação de extratos nesta primeira versão.
3. Transação confirmada é o lançamento realizado/contabilizado; ocorrência programada é previsão, não passivo confirmado.
4. Definir provedor de email e PostgreSQL com pooling compatível com Vercel antes de ativar cadastro/recuperação.
5. Escolher entre Prisma Accelerate/pooling do provedor ou pooler apropriado após selecionar o banco; reutilizar cliente Prisma por instância e limitar conexões.
6. Cron Vercel é auxiliar à geração idempotente; operações precisam permanecer corretas se o cron atrasar, repetir ou falhar.

## Riscos técnicos

- Isolamento multi-tenant pode falhar em uma consulta esquecida; centralizar escopo e reforçar com FKs/chaves compostas, testes negativos e revisão de cada caso de uso.
- Corridas de convite e criação de ocorrências; proteger com constraints e transações/estratégia de retry.
- Pool de conexões serverless; usar pooling externo e observar conexões/latência.
- Regras de datas mensais e fusos; persistir data civil e testar fim de mês/ano bissexto.
- Email transacional e recuperação dependem de serviço externo, DNS e entrega.
- Agregações do dashboard podem degradar com histórico; índices e consultas agregadas simples primeiro, medir antes de cache.
