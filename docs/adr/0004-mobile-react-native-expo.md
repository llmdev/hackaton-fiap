# ADR-0004: Mobile em React Native com Expo

- **Status:** Aceita
- **Data:** 2026-12-10
- **Decisores:** time do Rotininha (aceita em 2026-12-10)

## Contexto

O app mobile será React Native. O Expo é o caminho recomendado pela própria comunidade React Native para projetos novos, tem plugin oficial no Nx (`@nx/expo`) e simplifica build e distribuição.

## Decisão

- `apps/mobile` é um app **React Native com Expo** (Expo Router para navegação).
- O mobile conversa com o backend **apenas** pela API HTTP de `apps/web`, usando `libs/core/api-client`.
- A versão do SDK do Expo define a versão do React do monorepo; o Next.js é alinhado a ela.

## Alternativas consideradas

- **React Native CLI puro:** mais configuração nativa manual, sem ganho para o hackaton.
- **Next.js no mobile (PWA):** perde recursos nativos (notificações, background) importantes para um app de rotina.

## Consequências

- Atualizações de SDK do Expo exigem checar a compatibilidade do React com o Next.js antes.
- O mobile não importa nada de `apps/web` nem de `libs/ui-web` (imposto por tags do Nx).
