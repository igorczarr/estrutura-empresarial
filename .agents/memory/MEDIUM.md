# Memoria de Medio Prazo (Ciclo, Sprints & Dividas)
<!-- Teto rigoroso: 60 linhas | Poda obrigatoria: mantenha apenas os ultimos 5-8 marcos -->

## 1. Foco do Ciclo Atual
- Construcao progressiva do Repositorio Mestre Estrutura Empresarial (Fases 1 a 5): Fundacao White Label concluida; proximo ciclo foca no Nucleo Essencial (Fase 2) rumo a Oferta Principal Gestao (Fase 3).

## 2. Marcos e Sprints Concluidos Recentemente
- [Fase 1] Fundacao White Label concluida: Next.js 15 + TS strict + Tailwind v4, fronteira `core/` vs `client/`, Clerk RBAC + Plan/Quota Guard, Resend/R2/Trigger.dev/Sentry, UI Executive Precision, CLIs e 15 testes Vitest.
- [Infra/DB] PostgreSQL 16 Docker padronizado na porta `5433`, migracao `20261208011816_init_master_schema` aplicada e seed `norte-studio` (`agency`) executado com sucesso.

## 3. Dividas Tecnicas Abertas (Priorizadas)
- Atualizar `DATABASE_URL` no `.env` local para `localhost:5433` e preencher credenciais reais (Clerk, Resend, R2, Trigger.dev, Sentry).
- Implementar modulos de negocio das Fases 2 a 5 (Formularios/CRM/Financeiro basico -> Projetos/Equipe -> Portal/BI -> E2E).

## 4. Licoes Aprendidas & Bugs Recorrentes Resolvidos
- Servico PostgreSQL nativo do Windows ocupava `0.0.0.0:5432`, causando erro P1000 ao bater fora do container; `docker-compose.yml` e `.env.example` padronizados em `5433:5432`.
- Build estatico Next.js sem chaves Clerk exige `SKIP_ENV_VALIDATION=1` apenas no build estatico (`src/app/layout.tsx`), mantendo validacao fail-fast obrigatoria em runtime.
- Git no Windows com `http.sslBackend=schannel` falhou com `SEC_E_UNTRUSTED_ROOT` contra GitHub; configurado `http.sslBackend=openssl` localmente no repo `origin` (`v0.1.0`).
