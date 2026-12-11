## O que muda

<!-- Resumo em 1 a 3 frases: o que este PR faz e por quê. -->

## Tipo

<!-- Marque um. Deve bater com o prefixo da branch (ADR-0015). -->

- [ ] `feature/` — funcionalidade nova ou alteração de comportamento
- [ ] `fix/` — correção de bug
- [ ] `docs/` — documentação, ADR ou spec
- [ ] `chore/` — harness, configuração, dependências
- [ ] `refactor/` — sem mudança de comportamento

## Referências

<!-- Spec em docs/features/, ADRs relacionados, issue. Apague o que não se aplica. -->

- Spec:
- ADRs:
- Issue:

## Como testar

<!-- Passos para o revisor verificar a mudança (comandos, telas, requisições). -->

1.

## Capturas de tela

<!-- Obrigatório se mudou interface (web ou mobile). Apague a seção caso contrário. -->

## Checklist

- [ ] A branch segue `<tipo>/<descricao>` e trata de um único assunto ([ADR-0015](../docs/adr/0015-feature-branches-e-pull-requests.md))
- [ ] `pnpm harness` passa (docs, lint, typecheck e testes)
- [ ] Regras de negócio estão em `libs/core` com testes unitários ([ADR-0012](../docs/adr/0012-clean-architecture-com-nucleo-em-libs-core.md))
- [ ] Fronteiras de módulo respeitadas; API validada com `libs/contracts`
- [ ] Interface: usei a skill `frontend-design` e só tokens do design system ([ADR-0013](../docs/adr/0013-interfaces-com-a-skill-frontend-design.md))
- [ ] Decisão nova virou ADR; `docs/ARQUITETURA.md` atualizado se a arquitetura mudou
- [ ] Critérios de aceitação da spec marcados e status atualizado
- [ ] Erros que um sensor poderia ter evitado foram registrados em `docs/harness/aprendizados.md`

## Observações para o revisor

<!-- Pontos de atenção, dúvidas, trade-offs, o que ficou de fora. -->
