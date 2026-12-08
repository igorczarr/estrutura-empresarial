# Memoria de Longo Prazo (DNA & Invariantes)
<!-- Teto rigoroso: 80 linhas | Atualize apenas em mudancas estruturais definitivas -->

## 1. Identidade e Tese do Produto
- **Projeto:** Estrutura Empresarial (Repositorio Mestre White-Label)
- **Nicho / Vertical:** Pequenas empresas de servicos (Agencias, Consultorias, Estudios).
- **Proposta de Valor Central:** Plataforma operacional padronizada (80% nucleo imutavel) replicada por cliente com camada configuravel isolada (20%), conectando captacao, CRM, projetos, equipe e financeiro sem fork drift.

## 2. Arquitetura Raiz
- **Topologia:** 1 repositorio mestre -> clones isolados por cliente (1 deploy + 5 chaves externas independentes por cliente: Clerk, Resend, R2, Trigger.dev, Sentry) conectados a **1 banco PostgreSQL 16 compartilhado** (schema `public`, isolamento logico por `organizationId` + trava de deploy por `clientManifest.brand.clientSlug`), sincronizados via `upstream:sync`.
- **Frontend & Backend:** Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS v4 (design system "Executive Precision"), Zod, Prisma ORM.
- **Autenticacao & Integracoes:** Clerk Core 3 (`@clerk/nextjs@7.x`) Organizations + Webhook Svix, `auth.protect()` no nivel do recurso (`(app)/layout.tsx`) e `clerkMiddleware()` minimal, Resend, Cloudflare R2 (URLs pre-assinadas), Trigger.dev v3, Sentry.

## 3. Decisoes Arquiteturais Definitivas (ADRs)
- [ADR-01] Fronteira rigida `src/core/` (80% nucleo) vs `src/client/` (20% manifesto unico `@/client`). ESLint + fitness tests proibem imports cruzados.
- [ADR-02] Divisao dos 20%: marca, planos/quotas, Linkpage e Landing Pages sao editados apenas pela engenharia em `src/client/`. Formularios, funis, modelos e categorias sao editaveis pelo cliente no PostgreSQL.
- [ADR-03] Valores monetarios sempre em centavos inteiros (`BigInt`), nunca `float`. Diferenciar contratado, faturado, recebido, pendente e despesas.
- [ADR-04] Triple-Layer Security no servidor (`withAuthorizedContext`: Clerk + Membership PostgreSQL + Plan/Quota Gate) e `organizationId` em todas as tabelas de negocio.
- [ADR-05] Oferta centrada no Plano Gestao (`essential` como subconjunto, `intelligence` como expansao).
- [ADR-06] Banco unico compartilhado + 5 chaves independentes por cliente: `User.email` e indexado sem `@unique` global (`clerkUserId` permanece `@unique`); rotas privadas, publicas (`/f/[slug]`) e webhooks Clerk validam `clientSlug`, a Prisma Client Extension (`src/core/db/tenant-guard-extension.ts`) + fitness test contra `prisma/schema.prisma` bloqueiam em runtime qualquer query multi-tenant sem `organizationId`, e migracoes sao sempre aditivas (expand-and-contract).
- [ADR-07] PostgreSQL (`Membership.role`) e a fonte da verdade do RBAC granular: convites usam apenas roles nativos do Clerk (`org:admin`/`org:member`) + `publicMetadata.appRole` (eliminando setup manual de 7 custom roles por cliente), e `organizationMembership.updated` preserva o papel local sem sobrescrever edicoes feitas em `/equipe`.
- [ADR-08] Portal do Cliente (`CLIENT_PORTAL`) usa `Membership.clientId` nullable (FK aditiva -> `Client`, `ON DELETE SET NULL`) propagado via `publicMetadata.clientId`, nao consome assentos de `quotas.users` internos e tem downloads R2 bloqueados em servidor por `assertFileDownloadAllowed` (`isClientVisible === true` + posse da entidade).

## 4. Invariantes Inegociaveis
- Nunca expor credenciais/segredos em codigo, prompts ou logs.
- Nunca silenciar tipos (`any`, `@ts-ignore`) ou enfraquecer testes para forcar build verde.
- Nunca confiar em `organizationId` ou permissoes vindas do navegador.
- Manter modulos coesos (<=300 linhas em `src/core/`) e validacao obrigatoria via `npm run verify:fast`.
