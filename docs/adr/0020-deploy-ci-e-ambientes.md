# ADR-0020: Deploy na Vercel, APK via EAS e CI no GitHub Actions

- **Status:** Aceita
- **Data:** 2026-12-14
- **Decisores:** time (decidiu no grilling e aceitou em 2026-12-14), redigido por agente

## Contexto

Hospedagem, deploy e testes E2E estavam em "Decisões em aberto". Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pedem:
- pipeline de CI/CD versionado no repositório, acionado em push e PR (RNF04);
- testes unitários, de integração e um E2E de pelo menos um fluxo principal (RNF05);
- build reproduzível do mobile (APK, Expo ou instruções).

## Decisão

1. **Ambientes:** só dois. **Local**, com Postgres em Docker, e **produção**, com o Neon. Não há staging nem banco por PR.
2. **Web e API:** deploy na **Vercel**, só da `main` para produção. **Deploys de preview desativados**, porque usariam o banco de produção. As variáveis de ambiente ficam no painel da Vercel e o repositório tem só o `.env.example`.
3. **Mobile:** **APK Android via EAS Build** (perfil `preview`) e Expo Go no desenvolvimento. O iOS fica fora, porque exige conta paga da Apple. O README traz as instruções de instalação.
4. **E2E:** **Playwright** na web, cobrindo o fluxo central de ponta a ponta. O E2E no mobile não faz parte do MVP.
5. **CI no GitHub Actions**, em todo push e PR:
   - `pnpm harness` (docs, lint, typecheck, unitários);
   - testes de integração contra um Postgres em *service container*, criado e descartado a cada execução;
   - build da web;
   - Playwright.

   O merge na `main` exige tudo verde ([ADR-0015](0015-feature-branches-e-pull-requests.md)).

## Alternativas consideradas

- **Previews da Vercel com banco por PR (branches do Neon):** valida cada PR num ambiente real, mas o time optou por menos ambientes.
- **Staging separado:** mais um ambiente para manter num prazo de 6 semanas.
- **Maestro ou Detox para E2E no mobile:** o requisito pede um único fluxo E2E, e o web cobre.

## Consequências

- Um PR só é testado no CI e localmente, nunca num ambiente publicado.
- Migrações rodam direto em produção no deploy da `main`, então precisam ser compatíveis com a versão anterior.
- Sensors: o próprio pipeline do CI e a proteção da `main` no GitHub, com status checks obrigatórios.
- Esta decisão fecha "Hospedagem e deploy" e "Testes de componente e E2E" em `docs/ARQUITETURA.md`.
