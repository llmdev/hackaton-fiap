# ADR-0033: Aplicação das Preferências de acessibilidade no servidor, no web e no app

- **Status:** Proposta
- **Data:** 2026-12-28
- **Decisores:** agente (issue #27), aguardando revisão humana

## Contexto

O [ADR-0022](0022-preferencias-de-acessibilidade-persistidas-por-crianca.md) decidiu que as Preferências de acessibilidade ficam no servidor, por Criança, e que o app as aplica pelo tema. Faltava decidir:
- onde guardar cada item, já que "Entrar sem desenho" mora em `child_credentials` desde o [ADR-0030](0030-sessao-da-crianca-aparelho-vinculado-e-padrao.md);
- por onde o Responsável e a Criança leem e mudam as preferências;
- como cada item vira tema e comportamento no app, e o que o app usa enquanto a API não responde.

## Decisão

1. **Tabela `child_preferences`:** uma linha por Criança (`child_id` como chave, `family_id`, apagada em cascata com ela, CA-002-09), com `font_size` (1 a 4), `contrast` (`standard`/`high`), `color_mode` (`light`/`dark`), `palette` (`sol`/`mar`/`bosque`), `dyslexia_font`, `simple_mode`, `reduced_motion` e `sound`. Sem linha, valem as do padrão do core (`DEFAULT_PREFERENCES`).
2. **"Entrar sem desenho" continua só em `child_credentials`:** não há coluna duplicada. O caso de uso das preferências valida tudo antes e delega a gravação a `setSignInWithoutPatternUseCase`. A Criança nunca recebe nem muda esse item.
3. **Quem muda o quê fica no core** (`assertCanChangePreferences`): o Responsável da Família muda tudo; a Criança muda só `palette` e `sound`, e só as próprias. O resto é recusado com `access.child-preference-not-allowed` (403).
4. **Canais:**
   - o Responsável usa a página "Acessibilidade" da Criança no web (`/familia/criancas/[id]/preferencias`), por Server Action, com uma prévia do "Meu dia" que usa as variáveis do tema escolhido;
   - a Criança usa `GET` e `PATCH /api/eu/preferencias` no app. O `PATCH` é parcial e aceita todas as chaves do schema: quem recusa é o core.
5. **Tema no app:** `resolveThemeId` (design-tokens) escolhe o tema do DS. O alto contraste vence a paleta (`contraste` ou `contraste-escuro`); senão vale a paleta, com `-escuro` no modo escuro. `fontSize` vira a escala de fonte do `ThemeProvider` e `dyslexiaFont` vira a fonte de leitura. A escala do sistema continua valendo por cima: nenhum texto usa `allowFontScaling={false}`.
6. **Os outros itens** vêm por contexto na `ui-mobile` (`AccessibilityPreferencesProvider`): `useSimpleMode()`, `useSoundEnabled()` e `useReduceMotion()`, que fica `true` se a Criança pediu **ou** o sistema pede menos movimento. Cada tela aplica o modo simples e o som.
7. **Carga e cache:** a cada entrada da Criança, o app aplica o último valor guardado no SecureStore (`rotininha.prefs.<childId>`) e logo o troca pelo do servidor. Sem rede, fica o cache; sem cache, o padrão. Sem Criança na sessão, valem as do padrão.

## Alternativas consideradas

- **Migrar "Entrar sem desenho" para `child_preferences`:** juntaria tudo numa tabela, mas mexeria no login da Criança, que lê a credencial, e criaria duas fontes da verdade durante a migração.
- **Colunas em `children`:** a tabela é lida em muitas telas; as preferências mudam com outra frequência e têm regras de permissão próprias.
- **Rota HTTP para o Responsável também:** o mobile não tem tela de preferências para o Responsável (o CRUD fica no web, spec 002); a Server Action basta.
- **`PATCH` que só aceita paleta e som no schema:** a recusa viraria 422 de formato, e a regra de permissão ficaria fora do core.

## Consequências

- O tema do app muda sozinho quando outra Criança entra no mesmo aparelho, e é o mesmo em qualquer Aparelho vinculado (CA-002-11).
- Uma tela que anima precisa usar `useReduceMotion()` da `ui-mobile`; uma que toca som, `useSoundEnabled()`.
- O modo simples depende de cada tela: o "Meu dia" (#18) mostra só a atividade em destaque e "Ver o dia todo".
- Sensores: testes do core (CA-002-12, CA-002-07, CA-002-08), do HTTP (403 e 401), do api-client, de `resolveThemeId` e do mapa de preferências para tema (todas as paletas existem no DS), do provider do app (CA-002-11), dos formulários (semântica e teclado no web) e o teste de integração `apps/web/src/server/preferences.integration.spec.ts` (dois aparelhos, recusa da fonte, outra Família, exclusão).
