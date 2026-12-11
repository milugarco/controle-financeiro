# Finanças a Dois

Aplicação web para um casal acompanhar receitas, despesas e compromissos de um núcleo financeiro compartilhado. A interface é responsiva, funciona nos temas claro e escuro e centraliza as ações frequentes no dashboard.

Consulte também o [roadmap](docs/ROADMAP.md), a [arquitetura](docs/ARCHITECTURE.md), o [modelo de dados implementado](docs/DATABASE.md), os [controles de segurança](docs/SECURITY.md) e a [estratégia de testes](docs/TESTING.md).

## Funcionalidades

- Cadastro, login, confirmação de email e recuperação de senha.
- Criação de núcleo e convite de uso único para o segundo participante.
- Receitas, despesas, categorias e movimentações programadas, com autoria das operações.
- Dashboard mensal com saldo, totais e gráfico de entradas e saídas.
- Navegação entre meses pelo seletor junto ao título do dashboard.
- Atalhos em menu flutuante, formulários de movimentação e categoria em modais.
- Movimentações recentes em área rolável: carrega cinco inicialmente e mais cinco conforme a rolagem.
- Fechamento de meses anteriores. O saldo positivo vira receita no mês seguinte; o saldo negativo vira despesa.
- Histórico de auditoria do núcleo, acessível somente ao dono. Login e sessões não são registrados nessa trilha.
- Programações editáveis; ocorrências confirmadas e ignoradas permanecem no histórico.
- Identidade visual retrofuturista violeta, tema claro/escuro e suporte a movimento reduzido.

## Tecnologias

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, PostgreSQL, Prisma 7, Better Auth, Nodemailer, Vitest e Playwright.

## Requisitos

- Node.js 22 ou superior.
- PostgreSQL acessível pela aplicação.
- SMTP para confirmação de email e recuperação de senha.

## Desenvolvimento local

1. Instale as dependências com `npm ci`.
2. Copie `.env.example` para `.env` e preencha as configurações. Use um banco de desenvolvimento dedicado.
3. Aplique as migrations com `npm run db:deploy`.
4. Inicie a aplicação com `npm run dev`.

Principais variáveis:

| Variável | Uso |
| --- | --- |
| `DATABASE_URL` | PostgreSQL do ambiente; em produção, exige TLS. |
| `BETTER_AUTH_SECRET` | Segredo aleatório de pelo menos 32 caracteres. |
| `BETTER_AUTH_URL` | URL pública da aplicação; em produção, HTTPS. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Transporte de email. |
| `EMAIL_FROM` | Endereço remetente válido. |
| `NEXT_ALLOWED_DEV_ORIGINS` | Hostnames de desenvolvimento, se necessários. |
| `TEST_DATABASE_URL` | Banco descartável exclusivo para testes de integração e E2E. |

Nunca versione `.env`, segredos ou URLs com credenciais. `TEST_DATABASE_URL` não deve apontar para o banco de produção.

## Verificações e testes

- `npm run typecheck`: valida TypeScript.
- `npm run lint`: executa ESLint.
- `npm test`: testes unitários.
- `npm run test:integration`: testes PostgreSQL; exige `TEST_DATABASE_URL` isolada.
- `npm run test:e2e`: testes de navegador; exige `TEST_DATABASE_URL` isolada e inicia um servidor de teste em uma porta própria.
- `npm run build`: gera o Prisma Client e cria o build de produção.

## Deploy na Vercel

1. Importe o repositório do GitHub na Vercel e mantenha o framework Next.js detectado automaticamente.
2. Configure as variáveis de produção: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` e `EMAIL_FROM`.
3. Use PostgreSQL gerenciado com TLS e uma URL de conexão adequada a serverless. `BETTER_AUTH_URL` deve ser a URL HTTPS final.
4. Antes de publicar uma versão que contenha migrations novas, aplique-as ao banco de produção com `npm run db:deploy`, usando a `DATABASE_URL` de produção em ambiente seguro.
5. Deixe o comando de build como `npm run build` e a pasta de saída padrão da Vercel para Next.js. Não configure `.next` como uma pasta de saída manual.
6. Faça o deploy e valide cadastro, confirmação por SMTP, login, movimentações, permissões do histórico e fechamento mensal.

As migrations são versionadas em `prisma/migrations`. Não use `prisma db push` em produção. A migration `20261211170000_remove_login_audit` elimina da trilha os eventos de login gravados anteriormente e remove essa ação do enum.

## Estado do projeto

As fases 0 a 4 foram aprovadas. A Fase 5 segue em andamento; a Fase 6 cobre a configuração de produção, migrations, backups e smoke checks. Veja os critérios e pendências em [`docs/ROADMAP.md`](docs/ROADMAP.md).
