# ADR 0003: Provedor de autenticação gerenciado pela aplicação

- Estado: Proposto
- Data: 2026-12-08

## Contexto

Requisitos incluem email/senha, sessões seguras, recuperação e banco Prisma/PostgreSQL.

## Decisão

Avaliar Better Auth com email/senha, adapter Prisma, sessões persistidas e recuperação por email como escolha inicial. Auth.js Credentials foi comparado; sua documentação informa que o provider não persiste usuários por padrão, deixando mais gestão de credenciais para a aplicação. Confirmar manutenção, segurança, APIs atuais e integração Next.js antes de fixar dependência.

## Consequências

Menos lógica própria de sessão e recuperação, mas aumenta dependência de biblioteca e serviço de email. O desenho não delega autorização por household ao provedor: essa regra continua nos casos de uso.
