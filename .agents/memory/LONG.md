# Memoria de Longo Prazo (DNA & Invariantes)
<!-- Teto rigoroso: 80 linhas | Atualize apenas em mudancas estruturais definitivas -->

## 1. Identidade e Tese do Produto
- **Projeto:** Estrutura Empresarial (Repositorio Mestre White-Label)
- **Nicho / Vertical:** Pequenas empresas de servicos (Agencias, Consultorias, Estudios).
- **Proposta de Valor Central:** Plataforma operacional padronizada (80% nucleo imutavel) replicada por cliente com camada configuravel isolada (20%), conectando captacao, CRM, projetos, equipe e financeiro sem fork drift.

## 2. Arquitetura Raiz
- **Topologia:** 1 repositorio mestre -> clones isolados por cliente (1 deploy + 1 PostgreSQL 16 por cliente) sincronizados via `upstream:sync`.
- **Frontend & Backend:** Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS v4 (design system "Executive Precision"), Zod, Prisma ORM.
- **Autenticacao & Integracoes:** Clerk Organizations + Webhook Svix, Resend, Cloudflare R2 (URLs pre-assinadas), Trigger.dev v3, Sentry.

## 3. Decisoes Arquiteturais Definitivas (ADRs)
- [ADR-01] Fronteira rigida `src/core/` (80% nucleo) vs `src/client/` (20% manifesto unico `@/client`). ESLint + fitness tests proibem imports cruzados.
- [ADR-02] Divisao dos 20%: marca, planos/quotas, Linkpage e Landing Pages sao editados apenas pela engenharia em `src/client/`. Formularios, funis, modelos e categorias sao editaveis pelo cliente no PostgreSQL.
- [ADR-03] Valores monetarios sempre em centavos inteiros (`BigInt`), nunca `float`. Diferenciar contratado, faturado, recebido, pendente e despesas.
- [ADR-04] Triple-Layer Security no servidor (`withAuthorizedContext`: Clerk + Membership PostgreSQL + Plan/Quota Gate) e `organizationId` em todas as tabelas de negocio.
- [ADR-05] Oferta centrada no Plano Gestao (`essential` como subconjunto, `intelligence` como expansao).

## 4. Invariantes Inegociaveis
- Nunca expor credenciais/segredos em codigo, prompts ou logs.
- Nunca silenciar tipos (`any`, `@ts-ignore`) ou enfraquecer testes para forcar build verde.
- Nunca confiar em `organizationId` ou permissoes vindas do navegador.
- Manter modulos coesos (<300 linhas) e validacao obrigatoria via `npm run verify:fast`.
