# ADR 0001: Aplicação modular Next.js e limites de domínio

- Estado: Proposto
- Data: 2026-12-08

## Contexto

O produto é pequeno, mas armazena dados financeiros reais e exige isolamento forte, consistência e implantação serverless.

## Decisão

Usar um único deploy Next.js App Router com módulos por domínio e camadas Presentation, Application, Domain e Infrastructure. Casos de uso são a única via para regras financeiras; Prisma fica atrás de repositórios. PostgreSQL é fonte de verdade.

## Consequências

Menos operação distribuída e fronteiras explícitas de segurança/teste. Requer disciplina para não deixar Server Actions acumularem regra de negócio. Não introduzir microsserviços sem evidência de necessidade.
