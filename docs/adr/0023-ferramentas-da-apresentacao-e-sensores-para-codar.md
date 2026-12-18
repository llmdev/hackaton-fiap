# ADR-0023: Ferramentas da camada de apresentação e sensores para começar a codar

- **Status:** Aceita
- **Data:** 2026-12-16
- **Decisores:** time (decidiu os itens 1, 2, 3 e 5 e aceitou o ADR com o merge do PR #3 em 2026-12-16), redigido por agente

> No web, o roteador do App Router fica em `apps/web/app`, e não em `src/app`, porque `src/pages` colide com o Pages Router do Next.js ([ADR-0025](0025-roteador-do-web-na-raiz-do-projeto.md)).

## Contexto

Antes da primeira linha de código de produto, revisamos o harness contra o artigo [Harness engineering for coding agent users](https://martinfowler.com/articles/harness-engineering.html). Ficaram pendências:

- o [ADR-0019](0019-feature-sliced-design-na-ui-dos-apps.md) prevê um sensor para as camadas do FSD, mas não escolheu a ferramenta, e adiou o nome da camada `app` do FSD no web, que colide com o `src/app` do Next.js;
- testes de componente e a configuração do Expo Router estavam em "Decisões em aberto";
- o [ADR-0016](0016-postgres-neon-drizzle-e-isolamento-por-familia.md) exige testes de integração contra Postgres real, sem dizer como o banco sobe nos testes;
- o artigo aponta o comportamento como a parte mais fraca dos harnesses: uma spec como guide e uma suíte verde como sensor não garantem que cada critério da spec foi testado;
- o `libs/core` gera cobertura de testes, mas nenhum limite mínimo falha o build.

## Decisão

1. **Sensor do FSD com `eslint-plugin-boundaries`**, dentro do ESLint dos apps. Ele impõe as regras do ADR-0019: uma camada só importa camadas abaixo dela, e uma *slice* não importa outra da mesma camada. Entra junto com a primeira tela de cada app.
2. **A camada `app` do FSD se chama `providers`** nos dois apps: `src/providers` guarda providers, tema e estilos globais. `src/app` continua sendo só o roteador (App Router no web, Expo Router no mobile).
3. **Testes de componente com Testing Library e Vitest:** `@testing-library/react` com `jsdom` no web e em `libs/ui-web`; `@testing-library/react-native` no mobile e em `libs/ui-mobile`. Entram com o primeiro componente de cada lado.
4. **Expo Router é configurado na primeira issue que criar uma tela de navegação no mobile**, não antes. O [ADR-0004](0004-mobile-react-native-expo.md) já escolheu o Expo Router; só o momento estava em aberto. As rotas ficam em `apps/mobile/src/app` e apenas compõem `pages`.
5. **Postgres em Docker nos testes de integração**, local e no CI (serviço `postgres` do GitHub Actions), com a mesma versão de produção. Entra com o primeiro repositório.
6. **Todo critério de aceitação tem um id e um teste:**
   - nas specs, cada critério começa com um id `CA-NNN-XX`, em que `NNN` é o número da spec;
   - o teste que cobre o critério cita o id no nome (ex.: `it('CA-001-06: credita sementes uma única vez', …)`);
   - ao implementar um critério, o agente marca `[x]` na spec;
   - o sensor `check-acceptance` falha se um critério marcado `[x]` não tem teste com o id, se uma spec `Concluída` tem critério sem `[x]`, ou se um teste cita um id que não existe.
7. **Cobertura mínima no `libs/core`:** 90% de linhas, funções e statements e 85% de branches, medidos pelo Vitest (provider v8) a cada execução dos testes do core.

## Alternativas consideradas

- **Steiger** (linter oficial do FSD): exigiria outra ferramenta e outro passo nos hooks; o ESLint já roda em todos eles.
- **Nome `app-layer` ou `core` para a camada `app` do FSD:** `core` colide com `libs/core`; `providers` descreve o que a pasta tem.
- **PGlite em memória nos testes de integração:** dispensa Docker, mas não é o mesmo Postgres de produção.
- **Configurar o Expo Router já:** sem telas, seria configuração sem uso; a primeira tela mobile já precisa de navegação.
- **Sem rastreio de critérios:** a spec fica como guide sem sensor, que é o cenário que o artigo chama de insuficiente.

## Consequências

- Fecham "Testes de componente" e "Navegação do mobile" em `docs/ARQUITETURA.md`.
- As specs passam a ter ids estáveis por critério; renumerar um critério exige atualizar os testes.
- Um agente não consegue marcar um critério como feito sem um teste que o cite.
- **Nota de implementação (2026-12-17, issue #13, aprovada pelo time):** no mobile, o Vitest roda o React Native com o plugin [`vitest-native`](https://danfry1.github.io/vitest-native/), fixado na versão 0.14.1, a última que aceita o React Native 0.85. Ele exige `@babel/core` 7 e avisa que o Expo SDK 56 não tem suporte oficial, o que só afeta testes que carregam módulos do Expo (nas telas, mockamos o `expo-router`). Se ele deixar de servir, a alternativa é o `jest-expo`, com um novo ADR.
- Sensores: `check-acceptance` (novo, no fim de turno, no pre-commit e no CI); limite de cobertura nos testes do core; `eslint-plugin-boundaries` no lint dos apps; testes de integração com Postgres no CI. Ver [harness](../harness/README.md).
