# Memoria de Medio Prazo (Ciclo, Sprints & Dividas)
<!-- Teto rigoroso: 60 linhas | Poda obrigatoria: mantenha apenas os ultimos 5-8 marcos -->

## 1. Foco do Ciclo Atual
- Hardening pre-producao (`escapeHtml` + `after()`), bootstrap lazy via Clerk e **Fase 4** (Portal do Cliente + BI Avancado) concluidos localmente com migracao aplicada em `localhost:5433`; proximo passo e smoke test vivo em `localhost:3000`, publicar commit/tag `v0.4.0` e iniciar Fase 5 (E2E + hardening final).

## 2. Marcos e Sprints Concluidos Recentemente
- [Release v0.1.0] Fundacao White-Label (`f57113e`): Next.js 15, fronteira `core/` vs `client/`, Clerk RBAC, Postgres Docker `5433` e seed `estrutura-empresarial`.
- [Fase 2 + Guard] Nucleo Essencial (`/f/[slug]`, `/formularios`, `/crm`, `/operacao`, `/financeiro`, `/configuracoes`, `/dashboard`) + `tenant-guard-extension.ts` bloqueando em runtime queries sem `organizationId`.
- [Auth/Core 3] Upgrade `@clerk/nextjs` `^6.18.0 -> ^7.12.2`, `afterSignOutUrl` movido para `ClerkProvider`, `clerkMiddleware()` limpo + `auth.protect()` em `(app)/layout.tsx`.
- [Fase 3 — Onda 1] `Modal` inline (fim dos `window.prompt`), Operacao (`Project`, `ProjectTemplate`, subtarefas, `Comment`, R2 `FileAsset`), Propostas (`PROP-AAAA-NNN`) e Financeiro Full (`projectId`, recorrencia, Margem).
- [Fase 3 — Onda 2] Landing Pages (`/` + `/p/[slug]` + cota `publicPages`), Equipe (`/equipe` + convites Clerk + protecao ultimo OWNER), Relatorios (`/relatorios` + CSV UTF-8 BOM) e Automacoes (`AutomationRule` + cron Trigger.dev).
- [Hardening + Fase 4] `escapeHtml` + `after()` nas automacoes, bootstrap lazy verificado via Clerk Backend API, migracao `Membership.clientId`, Portal do Cliente (`/portal`, `/portal/projetos/[id]`, aprovacao/revisao, R2 IDOR guard, convites em `/crm` e `/equipe`) e BI Avancado (`advanced_bi` em `/relatorios` com graficos SVG, deltas, MRR/ARR, forecast 30/60/90d, rentabilidade Cliente/Servico, SLA e CSV).

## 3. Dividas Tecnicas Abertas (Priorizadas)
- Validar fluxo vivo em `localhost:3000` (bootstrap `OWNER`, `CLIENT_PORTAL` em `/portal` e `CLIENT_PLAN_OVERRIDE=intelligence` em `/relatorios`), decidir tracking de `.agents/skills/` + `skills-lock.json` e publicar commit/tag `v0.4.0`.
- Implementar Fase 5 (testes E2E com Playwright + revisao final de deploy) e rate-limit distribuido na borda para `/api/public/forms/[slug]/submit`.

## 4. Licoes Aprendidas & Bugs Recorrentes Resolvidos
- `CLIENT_PORTAL` com `files:read` exige verificacao explicita de `isClientVisible` e posse do cliente/projeto em `/api/files/presign` (`assertFileDownloadAllowed`) para evitar IDOR.
- `after()` de `next/server` lanca erro fora de request scope (Vitest/CLI); `runAfterResponse` encapsula com fallback seguro para testes unitarios.
- Servico PostgreSQL nativo do Windows ocupa `5432`; Docker usa porta `5433`.
- `verify-fast.mjs` oculta `[WARN]` quando exit=0; rodar `node scripts/cli/verify-core-integrity.mjs` diretamente garante 0 arquivos > 300 linhas em `src/core/`.
- `NextResponse.json` e props Server->Client falham com `BigInt`; usar `serializeJson` / `jsonOk` (`src/core/http/json.ts`).
