# Inteligencia Organica & Critica do Projeto
<!-- Teto rigoroso: 70 linhas | Sem elogios vazios; atualize com sinais reais via handoff ou @project-pulse -->

## 1. Coerencia Produto x Codigo
- Plataforma completa de Ponta a Ponta (Fases 1 a 4): Landing/Form -> CRM/Proposta -> Projeto/Template + R2 -> Financeiro/Margem -> Equipe -> Portal do Cliente (`CLIENT_PORTAL`) -> Relatorios & BI Avancado (`advanced_bi`), 100% `src/core/` <= 300 linhas, `BigInt` estrito e `tenant-guard-extension.ts` cobrindo 26/26 modelos multi-tenant.

## 2. Pontos Cegos & Riscos Silenciosos
- **Working tree acumulado:** Fases 2, 3, Hardening e Fase 4 seguem sem commit desde `v0.1.0` (`f57113e`); qualquer erro operacional local sem snapshot `v0.4.0` aumenta o risco de perda/conflito.
- **Skills locais no repo mestre:** `.agents/skills/` (Clerk) e `skills-lock.json` estao *untracked*; se entrarem no commit sem filtro, clones/atualizacoes via `upstream:sync` podem carregar tooling de desenvolvimento nao necessario.
- **Validacao runtime pendente:** Toda a logica passou em build, typecheck e 45 testes unitarios/seguranca, mas o fluxo vivo contra Clerk/Resend/R2 em `localhost:3000` ainda precisa do smoke test manual.
- **Rate-limit in-memory:** `/api/public/forms/[slug]/submit` ainda usa `Map` local; insuficiente em serverless multi-instancia sem borda/Upstash.

## 3. Trade-offs & Dissonancias Abertas
- `CLIENT_PORTAL` vinculado via `Membership.clientId` (1 usuario -> 1 `Client`): simplifica o isolamento em queries sem tabela join N:N, mas um mesmo contato externo que represente duas empresas clientes precisara de e-mails distintos ou evolucao futura para `ClientPortalAccess`.
- Graficos SVG nativos no BI Avancado evitam dependencias pesadas (Recharts) e preservam bundle enxuto, ao custo de interatividade basica via tooltips nativos `<title>`.

## 4. Alavancas 80/20 (Maior Retorno Agora)
1. **Congelar baseline `v0.4.0`:** Decidir `.agents/skills/` (ignorar ou versionar), validar o fluxo vivo em `localhost:3000` e commitar/taguear `v0.4.0`.
2. **Fase 5 — E2E & Borda:** Cobrir fluxos criticos (Form -> CRM -> Portal -> Financeiro) com Playwright e substituir rate-limit in-memory antes de abrir primeiro cliente em producao.

## 5. Pulso Atual
- **Coesao/Modularidade:** Alta — `verify:core` com 0 erros/0 warnings, 12 suites / 45 testes verdes e migracoes aplicadas em `localhost:5433`.
- **Risco Principal:** Acumulo de mudancas nao commitadas desde `f57113e` e ausencia de smoke test vivo em `localhost:3000`.
