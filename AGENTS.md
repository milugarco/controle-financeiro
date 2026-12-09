# Instruções de trabalho

## Princípios

- Priorizar confidencialidade financeira, integridade dos dados e simplicidade de uso.
- Manter regras de negócio no domínio/aplicação; UI e handlers não consultam Prisma diretamente.
- Validar toda entrada e autorização no servidor. Nunca autorizar apenas por IDs enviados pelo cliente.
- Usar Decimal para valores e datas civis para datas financeiras.
- Operações dependentes devem ser atômicas e idempotentes quando houver repetição possível.
- Seguir TDD para regras críticas financeiras, recorrências e autorização.
- Não declarar fase concluída sem atender seus critérios de aceite em `docs/ROADMAP.md`.
- Registrar mudanças arquiteturais relevantes como ADR em `docs/adr/`.

## Limites desta etapa

O trabalho autorizado neste primeiro momento é a Fase 0 e a preparação documentada da Fase 1. A implementação depende da aprovação do usuário após revisão deste planejamento.

## Revisões necessárias antes de release

Revisar isolamento por household, sessões e cookies, validação, rate limiting, segredos, dependências, logs, backups, TLS, migrations e cobertura dos fluxos críticos. Não registrar dados pessoais, tokens ou valores financeiros em logs.
