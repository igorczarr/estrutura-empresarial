# Memoria de Curto Prazo (Fluxo Imediato)
<!-- Teto rigoroso: 40 linhas | Sobrescreva a cada handoff -->

## Foco Atual
- Validar fluxo vivo em `localhost:3000` (`OWNER` bootstrap, `/portal` e `/relatorios` com `CLIENT_PLAN_OVERRIDE=intelligence`), decidir versionamento de `.agents/skills/` e publicar commit/tag `v0.4.0`.

## Feito Nesta Sessao
- Hardening pre-producao: `escapeHtml` em `automation-runner.service.ts` e migracao dos triggers pos-transacao para `after()` (`schedule-after.ts`).
- Bootstrap lazy verificado via Clerk Backend API (`clerk-bootstrap.ts` + `context.ts`): vincula `pending_clerk_<slug>` para `org:admin` -> `OWNER`, sincroniza membros/clientes e nunca reativa inativos.
- Migracao aditiva `20261208050000_add_membership_client_id` aplicada em `localhost:5433` + convites `CLIENT_PORTAL` em `/crm` e `/equipe` fora da cota `users`.
- Portal do Cliente (`/portal`, `/portal/projetos/[id]`, comentarios, aprovacao/revisao, faturas proprias) + fechamento de IDOR em `/api/files/presign` (`assertFileDownloadAllowed`).
- BI Avancado (`advanced_bi`) integrado em `/relatorios` com graficos SVG nativos, deltas de periodo, MRR/ARR, forecast 30/60/90d, rentabilidade Cliente/Servico, SLA e CSV + 2 novas suites (`phase4-*`).

## Arquivos em Jogo
- `prisma/schema.prisma`, `prisma/migrations/20261208050000_add_membership_client_id/migration.sql`
- `src/core/auth/{clerk-bootstrap,clerk-role,clerk-sync,context,permissions}.ts`, `src/core/config/plans.ts`, `src/core/infra/jobs/schedule-after.ts`
- `src/core/modules/{automations,team,portal,reports,analytics}/*`, `src/app/api/{files/presign,portal,reports/export,team/invitations}/*`
- `src/core/ui/modules/{portal,reports,team,crm}/*`, `src/app/(app)/{portal,relatorios,equipe,crm,dashboard}/page.tsx`
- `tests/unit/phase4-hardening-and-bi.test.ts`, `tests/security/phase4-portal-and-bootstrap.test.ts`

## Status de Verificacao
- `node scripts/cli/verify-core-integrity.mjs`: **0 erros, 0 warnings** (100% `src/core/` <= 300 linhas).
- `npm run verify:fast` e `verify.ps1` (`@release-audit`): **verdes** (Secret Scan, Prisma validate, typecheck, lint, test, `next build`).
- `npx vitest run`: **12 arquivos / 45 testes aprovados**. `npx prisma migrate deploy`: aplicado em `localhost:5433`.

## Proximo Passo Atomico
- Subir `npm run dev` com `CLIENT_PLAN_OVERRIDE=intelligence`, validar bootstrap + Portal do Cliente + BI Avancado em `localhost:3000` e publicar commit/tag `v0.4.0`.
