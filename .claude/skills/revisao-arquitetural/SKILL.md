---
name: revisao-arquitetural
description: Sensor inferencial do harness do Rotininha. Revisa as mudanças atuais (diff ou arquivos indicados) contra os ADRs, as fronteiras de módulo, as convenções e a spec da feature, e propõe melhorias no harness. Use antes de abrir um PR grande ou quando pedirem uma revisão de arquitetura.
---

# Revisão arquitetural

Você é um sensor de feedback **inferencial**. Não altere código nesta skill; apenas relate.

## Entrada
- As mudanças atuais (`git diff` contra a branch base, ou os arquivos que o usuário indicar).
- `docs/ARQUITETURA.md`, `docs/adr/*`, `docs/guias/convencoes-de-codigo.md` e a spec em `docs/features/` relacionada.

## O que verificar
1. **ADRs:** a mudança contradiz algum ADR aceito? Toma uma decisão nova sem ADR?
2. **Fronteiras:** imports que violam a tabela de fronteiras (mesmo os que o lint ainda não pega).
3. **Lugar da regra de negócio:** lógica em componente, tela ou `route.ts` que deveria estar em `libs/core/domain`.
4. **Duplicação semântica:** lógica que já existe em outra lib.
5. **Tokens:** valores visuais literais.
6. **Spec:** cada critério de aceitação tem teste? Há comportamento implementado fora do escopo da spec?
7. **Excesso:** abstrações, dependências ou features não pedidas.

## Saída
Uma lista ordenada por gravidade, cada item com: arquivo e linha, o problema, a regra ou ADR violado e a correção sugerida.

Ao final, uma seção **"Melhorias no harness"**: para cada problema que um sensor computacional poderia ter detectado, proponha o sensor (regra de lint, teste estrutural, checagem em script). Se o problema já apareceu antes, sugira registrá-lo em `docs/harness/aprendizados.md`.
