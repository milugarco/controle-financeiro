# Segurança

## Controles implementados

- Rotas privadas e Server Actions resolvem a sessão no servidor e derivam o household pelo usuário autenticado. Consultas e alterações financeiras usam esse escopo; IDs recebidos do cliente não autorizam acesso por si só.
- Entradas de categorias, movimentações, recorrências e convites são verificadas no servidor. Valores monetários usam `Prisma.Decimal`; datas financeiras são tratadas como datas civis.
- SQL para locks de recorrência e convites usa `Prisma.sql` com parâmetros. Tokens de convite são aleatórios, armazenados como SHA-256, expiram em três dias e só podem ser usados uma vez.
- Better Auth aplica limites persistidos no PostgreSQL em produção para login, cadastro, recuperação de senha e reenvio de confirmação. Em desenvolvimento, armazenamento em memória pode ser usado quando a confirmação por email está desativada.
- Cookies do Better Auth usam `HttpOnly` e `SameSite=Lax` por padrão; cookies seguros são habilitados em produção. A aplicação só confia na URL de autenticação configurada.
- Produção exige URL de autenticação HTTPS, conexão PostgreSQL com `sslmode=require` ou `verify-full` e configuração completa de SMTP.
- Cabeçalhos incluem CSP, `X-Content-Type-Options`, `Referrer-Policy`, proteção contra frames, `Permissions-Policy` e HSTS em produção.
- A CSP restringe origens a `self`, desativa objetos e limita formulários e frames. Para compatibilidade com a renderização atual do Next.js, `script-src` e `style-src` permitem inline; isso reduz a proteção contra XSS em comparação com uma CSP por nonce e permanece como melhoria para a etapa de release.
- O email é enviado por SMTP com TLS obrigatório, salvo SMTPS na porta 465. Senhas, tokens e valores financeiros não são escritos pela aplicação em logs operacionais.
- A trilha `AuditLog` registra alterações financeiras e administrativas necessárias à prestação de contas, com acesso apenas ao dono do núcleo. Snapshots podem conter valores financeiros e são dados sensíveis protegidos por autorização no servidor.
- Eventos de login e sessão não são registrados na trilha de auditoria. A migration `20261211170000_remove_login_audit` remove eventos de autenticação antigos dessa trilha; sessões do Better Auth continuam armazenadas no banco conforme o modelo de autenticação.
- A auditoria não copia observações livres, senhas, tokens, IPs ou user agents. Logs operacionais não devem incluir dados pessoais, credenciais ou valores financeiros.

## Itens que ainda dependem do ambiente de produção

- Confirmar SMTP com destinatário real e monitorar falhas sem registrar tokens ou payloads sensíveis.
- Configurar PostgreSQL gerenciado, pooler, backups, retenção, RPO/RTO e testar restauração.
- Verificar rate limiting compartilhado para múltiplas instâncias, TLS do provedor, rotação de segredos e privilégios de banco.
- Revisar revogação de todas as sessões após troca de senha e executar um teste de segurança do deploy.
- Avaliar uma CSP por nonce com renderização dinâmica e medir o impacto de desempenho antes de adotá-la.
- Definir política operacional de retenção, backup e restauração para `AuditLog`, incluindo os requisitos de exclusão de usuário e núcleo.

## Revisão antes de release

Validar isolamento entre households, sessões/cookies, validação e autorização no servidor, limites de requisição, segredos, dependências, logs, backups/restauração, TLS, migrations e fluxos críticos. Não liberar diante de falha crítica conhecida.
