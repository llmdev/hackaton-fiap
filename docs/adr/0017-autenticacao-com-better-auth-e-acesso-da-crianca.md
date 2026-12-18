# ADR-0017: Autenticação com Better Auth e acesso da criança por aparelho vinculado

- **Status:** Aceita
- **Data:** 2026-12-14
- **Decisores:** time (decidiu no grilling e aceitou em 2026-12-14), redigido por agente

> Os Route Handlers ficam em `apps/web/app/api` desde o [ADR-0025](0025-roteador-do-web-na-raiz-do-projeto.md).

## Contexto

A autenticação estava em "Decisões em aberto". Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pedem:
- login de responsáveis por e-mail e senha (RF20);
- acesso da criança configurado pelo responsável, por perfil protegido e "padrão de desenho" (RF10);
- crianças sem acesso a ações administrativas (RN04);
- acessibilidade verificável (RNF03).

A sessão precisa funcionar no web (Next.js) e no mobile (Expo).

## Decisão

1. **Biblioteca:** **Better Auth**, montado em `apps/web/src/app/api/auth/[...all]` com o adaptador Drizzle ([ADR-0016](0016-postgres-neon-drizzle-e-isolamento-por-familia.md)).
2. **Responsáveis:** login por e-mail e senha.
   - Web: sessão por cookie httpOnly.
   - Mobile: plugin `@better-auth/expo`, com o token guardado no SecureStore.
3. **Crianças:** cada criança é um usuário do Better Auth **sem e-mail nem senha**, com papel `crianca`, ligado à família. Há um único mecanismo de sessão para os dois papéis.
4. **Aparelho vinculado:**
   - o responsável faz login no celular da criança e **vincula o aparelho** à família;
   - o servidor emite um token de aparelho;
   - sem esse vínculo prévio, nenhuma criança consegue entrar.
5. **Padrão de desenho:**
   - um plugin próprio do Better Auth expõe `/sign-in/pattern`;
   - o endpoint só aceita pedidos com token de aparelho vinculado;
   - ele confere o padrão da criança escolhida e cria a sessão pelo `internalAdapter`.
6. **Regras do padrão:**
   - grade 3×3, com no mínimo 4 pontos e sem repetir ponto;
   - só o responsável cadastra e redefine o padrão;
   - o servidor guarda apenas o hash (scrypt com salt por criança);
   - depois de 5 erros seguidos, o login daquela criança pausa por 5 minutos com mensagem acolhedora e o responsável recebe um alerta. Não há perda de pontos nem outra punição (RN01), e o responsável pode destravar na hora.
7. **"Entrar sem desenho":**
   - é uma preferência de acessibilidade por criança, configurada pelo responsável;
   - com ela ligada, o responsável entra no aparelho vinculado, escolhe a criança, e o app guarda a **sessão da criança** (papel `crianca`);
   - ao abrir o app, a criança cai direto em "Meu dia";
   - a sessão dura até o responsável sair ou desvincular o aparelho;
   - a sessão guardada nunca é a do responsável.
8. **Área do responsável no mobile:** exige sempre o login do próprio responsável.
9. **O `core` não conhece o Better Auth:** um adaptador converte a sessão num `Actor` (papel, `id`, `familyId`), passado aos casos de uso.

## Alternativas consideradas

- **Token de criança próprio, fora do Better Auth:** dois mecanismos de sessão para manter e testar.
- **PIN numérico ou PIN de figuras:** mais simples e mais acessíveis, mas o time escolheu o padrão de desenho, já previsto no protótipo. O "Entrar sem desenho" atende quem não consegue desenhar.
- **Padrão de desenho válido em qualquer aparelho:** um padrão 3×3 tem poucas combinações e costuma ficar marcado na tela. Sem vínculo prévio, seria um login fraco para dados de menores.
- **Pontos tocáveis um a um como alternativa acessível ao desenho:** descartado para reduzir complexidade. O "Entrar sem desenho" cobre esse caso.

## Consequências

- Uma única sessão e um único `Actor` atendem web, mobile, responsável e criança.
- O plugin de padrão é código de segurança próprio e precisa de testes: hash, limite de tentativas, aparelho não vinculado, criança de outra família.
- Para gravar o cookie ou token num endpoint de plugin, é preciso conferir a documentação do Better Auth na versão instalada antes de implementar.
- Sensors: testes unitários das regras do padrão no `core` e testes de integração do login (aparelho vinculado, bloqueio, isolamento).
- Esta decisão fecha "Autenticação" em `docs/ARQUITETURA.md`.
