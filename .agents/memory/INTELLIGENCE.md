# Inteligencia Organica & Critica do Projeto
<!-- Teto rigoroso: 70 linhas | Sem elogios vazios; atualize com sinais reais via handoff ou @project-pulse -->

## 1. Coerencia Produto x Codigo
- A arquitetura entrega fielmente a tese 80/20 do briefing: nucleo unico em `src/core/`, camada visual/comercial travada pela engenharia em `src/client/`, e processos dinamicos modelados no PostgreSQL 16 (porta `5433`).

## 2. Pontos Cegos & Friccoes Silenciosas
- **Onboarding de 5 servicos por cliente:** Como cada clone exige chaves reais (Clerk, Resend, R2, Trigger.dev, Sentry), o tempo de setup pode comer margem se nao houver checklist/automacao de provisionamento.

## 3. Trade-offs & Dissonancias Abertas
- Linkpage e Landing Pages sem editor visual para o cliente protegem estetica e receita de manutencao, mas exigem SLA agil de engenharia para alteracoes de copy/layout.

## 4. Alavancas 80/20 (Maior Retorno Agora)
1. Fechar o ciclo vivo ponta a ponta na Fase 2 (`/f/[slug] -> Lead -> Cliente -> Contrato/Parcela -> Dashboard KPIs`) com funcoes puras testaveis em `src/core/modules/analytics/`.
2. Validar `.env` local (`localhost:5433` + chaves reais) antes de iniciar telas operacionais da Fase 2.

## 5. Pulso Atual
- **Coesao/Modularidade:** Alta — fronteira `core/` vs `client/` imposta por ESLint, script CLI e fitness test automatizado.
- **Risco Principal:** Friccao operacional na replicacao de credenciais externas a cada novo cliente clonado.
