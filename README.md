# Controle financeiro compartilhado

Aplicação web para organizar as finanças de duas pessoas em um núcleo compartilhado. Consulte o [roadmap](docs/ROADMAP.md), a [arquitetura](docs/ARCHITECTURE.md), o [modelo de dados](docs/DATABASE.md) e os [controles de segurança](docs/SECURITY.md).

## Estado

As fases 0 a 4 foram implementadas e aprovadas. A Fase 5 (segurança, qualidade e UX) está em andamento. O deploy e a validação de backups permanecem para a Fase 6.

## Stack

Next.js App Router, TypeScript strict, PostgreSQL, Prisma, Tailwind CSS, Zod, Better Auth, Vitest e Playwright.

## Desenvolvimento local

1. Instale Node.js 22 ou superior.
2. Copie o arquivo .env.example para .env e configure PostgreSQL, Better Auth e SMTP.
3. Execute npm install, npm run db:deploy e npm run dev.
4. Use npm test para os testes unitários.
5. Configure TEST_DATABASE_URL com um banco PostgreSQL descartável e isolado antes de executar npm run test:integration ou npm run test:e2e. Os testes criam e removem registros.
6. Use npm run test:e2e para os fluxos de navegador.

Em produção, configure URL HTTPS, PostgreSQL com TLS, SMTP, segredos e backups. Não execute prisma db push; use migrações versionadas com npm run db:deploy.
