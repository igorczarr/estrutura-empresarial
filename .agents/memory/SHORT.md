# Memoria de Curto Prazo (Fluxo Imediato)
<!-- Teto rigoroso: 40 linhas | Sobrescreva a cada handoff -->

## Foco Atual
- Iniciar Fase 2 (Nucleo Essencial) sobre a fundacao white-label validada e migrada.

## Feito Nesta Sessao
- Implementada a Fase 1 completa (`src/core/` vs `src/client/`, schema Prisma mestre, 3 presets de nicho, Clerk RBAC + Plan/Quota Guard, Resend, R2, Trigger.dev, Sentry, UI Executive Precision e CLIs).
- Resolvido conflito da porta `5432` no Windows padronizando Docker PostgreSQL 16 na porta `5433`.
- Aplicada migracao `20261208011816_init_master_schema` e executado `npm run db:seed` (`norte-studio` com preset `agency`).
- Validado `npm run verify:fast` com exito total (3 arquivos / 15 testes Vitest + `next build`).

## Arquivos em Jogo
- `prisma/schema.prisma`, `prisma/migrations/20261208011816_init_master_schema/migration.sql`, `docker-compose.yml`, `.env.example`
- `src/core/config/plans.ts`, `src/core/auth/guard.ts`, `src/client/index.ts`, `scripts/verify-fast.mjs`

## Status de Verificacao
- `npm run verify:fast` passou (exit 0): `verify:core`, `prisma:validate`, `tsc`, `eslint`, `vitest` (15/15) e `next build` verdes.

## Proximo Passo Atomico
- Abrir chat limpo com `/plan /grill-me` para especificar e implementar a Fase 2: Formularios dinamicos (`/f/[slug]`) -> ingestao CRM, Leads/Clientes, CRM basico, Servicos/Tarefas, Financeiro basico em centavos e Dashboard v1.
