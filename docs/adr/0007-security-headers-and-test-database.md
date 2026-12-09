# ADR 0007: Cabeçalhos de segurança e banco de teste isolado

## Contexto

A aplicação guarda dados financeiros compartilhados. A revisão da Fase 5 identificou que os cabeçalhos não definiam CSP e que os testes de integração podiam apontar para o banco configurado para a aplicação.

## Decisão

- Enviar CSP, proteção contra frames, `nosniff`, política de referência e permissões de recursos; habilitar HSTS somente em produção.
- Manter scripts e estilos inline permitidos na CSP para compatibilidade com a renderização Next.js atual. A migração para nonce requer medir o custo de renderização dinâmica e permanece uma melhoria futura.
- Exigir HTTPS para a URL Better Auth, TLS para PostgreSQL e configuração completa de SMTP em produção.
- Usar `TEST_DATABASE_URL` explicitamente para integração. O setup de testes falha se ela não estiver definida e nunca substitui esse valor por `DATABASE_URL`.

## Consequências

A CSP restringe recursos e reduz superfícies de carregamento externo, mas a permissão inline limita sua proteção contra XSS. Os testes precisam de uma base descartável dedicada e não devem ser executados com credenciais de produção.
