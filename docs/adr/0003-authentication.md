# ADR 0003: Provedor de autenticação gerenciado pela aplicação

- Estado: Aceito para Fase 1
- Data: 2026-12-08

## Contexto

Requisitos incluem email/senha, sessões seguras, recuperação e persistência PostgreSQL.

## Decisão

Better Auth foi adotado para email/senha, sessões persistidas, confirmação de email e recuperação por email. A persistência de autenticação usa o driver PostgreSQL nativo (`pg`) por meio de um pool de conexões. O adapter Prisma foi substituído durante a integração após incompatibilidade operacional observada no cadastro. Prisma continua sendo usado para o domínio financeiro e household. Auth.js Credentials foi comparado; sua documentação informa que o provider não persiste usuários por padrão, deixando mais gestão de credenciais para a aplicação.

## Consequências

Menos lógica própria de sessão e recuperação, mas aumenta dependência de biblioteca e serviço de email. Existem dois caminhos de acesso ao PostgreSQL (Better Auth via `pg` e domínio via Prisma), que devem permanecer cobertos por testes de integração. O desenho não delega autorização por household ao provedor: essa regra continua nos casos de uso. Em desenvolvimento, confirmação é dispensada; em produção, SMTP e confirmação são requisitos operacionais.
