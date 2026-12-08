# AGENTS.md - estrutura-empresarial

## 1. Identidade e Sistema de Memoria
- **Projeto:** estrutura-empresarial
- **Stack:** Full-stack / Geral
- **Boot de Memoria (ler nesta ordem ao abrir chat novo):**
  1. @.agents/memory/LONG.md
  2. @.agents/memory/MEDIUM.md
  3. @.agents/memory/SHORT.md
  4. @.agents/memory/INTELLIGENCE.md

## 2. Mapa Rapido do Repositorio
- `src/` (preencha os diretorios principais conforme o projeto evoluir)
- Pastas de dados, caches, builds e dependencias estao bloqueadas em `.antigravityignore`.

## 3. Verificacao e Controle de Qualidade
- Apos editar codigo, execute a skill `verify-fast` (typecheck, build, lint/pytest e secret scan).
- Validacao visual e manual em localhost; nao dispare subagente `browser` sem pedido explicito.
- Respeite o Circuit Breaker: 2 falhas seguidas no mesmo erro -> pare e apresente diagnostico.

## 4. Protocolo Operacional
1. Features novas ou refactors: iniciar com `/plan /grill-me` em chat limpo.
2. Erro de direcao no chat: usar `/rewind` em vez de acumular correcoes no historico.
3. Diagnostico critico/estrategico do projeto: rodar `@project-pulse`.
4. Fim de sprint ou ~120 passos: rodar a skill `handoff` (atualiza as 3 camadas + INTELLIGENCE.md) e abrir nova conversa.
5. Antes de commit/push relevante: invocar `@release-audit`.
