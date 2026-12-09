# Segurança

## Modelo de ameaça resumido

Dados financeiros são privados por household. Ameaças prioritárias: acesso cruzado por IDOR, sessão roubada, abuso de autenticação/convites, XSS/CSRF, vazamento de segredos, logs excessivos, SQL injection e indisponibilidade/exaustão do banco.

## Controles obrigatórios

- Autenticar no servidor em cada operação privada; nunca confiar em household ID vindo do cliente.
- Derivar membership da identidade autenticada e aplicar escopo household em leitura e escrita. Testar usuário sem household, membro autorizado e usuário de outro household.
- Zod no limite servidor, autorização no caso de uso, consultas parametrizadas via Prisma; não construir SQL inseguro com concatenação.
- Cookies HttpOnly, Secure em produção, SameSite adequado; proteção CSRF coerente com as mutações e configuração do provedor de auth. Não assumir que Server Actions tornam autorização dispensável.
- Rate limit para login, signup, convite, recuperação de senha e endpoints caros; em serverless, usar armazenamento distribuído/serviço compatível, nunca memória local como controle efetivo.
- Hash de senha e tokens de recuperação/convite com algoritmo seguro, expiração, uso único e armazenamento de token não reversível quando aplicável.
- Headers de segurança (CSP ajustada à aplicação, frame protection, content type, referrer policy e HSTS em produção); evitar HTML não confiável.
- Segredos apenas em variáveis privadas do ambiente. `.env.example` contém nomes/placeholders, nunca credenciais. Nenhum segredo em `NEXT_PUBLIC_*`.
- TLS obrigatório do app ao PostgreSQL e integrações; verificar configuração do provedor.
- Logs operacionais mínimos: sem senha, token, cookie, observações ou descrição/valor de movimentações. Erros públicos genéricos; detalhes apenas em logs protegidos sem payload sensível.
- Dependências fixadas/lockfile, revisão de atualizações e auditoria antes de release.
- Backups automáticos com retenção e teste periódico de restauração; definir RPO/RTO e controlar acesso aos backups.
- PostgreSQL serverless com pooler/limites adequados, conexões curtas e cliente reutilizado por instância.

## Sessões e contas

Proposta de Better Auth com sessões armazenadas no banco, email verificado, recuperação por email de token único e expiração. Confirmar opções atuais de cookie, hash, rotação/revogação de sessão e limitação de tentativas antes de implementação. Após troca de senha, permitir revogar sessões ativas. Cadastro/convite deve impedir enumeração de email quando aplicável.

## Revisão de release

Revisar autorização em todos os casos de uso, IDOR entre households, CSRF/XSS, rate limit distribuído, cookies, headers, variáveis, logs, dependências, migrations, TLS, pooling, backup/restauração e configuração de deploy. Falhas críticas bloqueiam release.
