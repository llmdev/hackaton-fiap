# Documentação de domínio

Como as skills de engenharia devem consumir a documentação de domínio do Rotininha ao explorar o código.

## Antes de explorar, leia

- **`GLOSSARY.md`** na raiz do repositório.
- **[`docs/adr/`](../adr/README.md)**: leia os ADRs que tocam a área em que você vai trabalhar.

Se algum desses arquivos não existir, **siga em silêncio**. Não aponte a ausência nem sugira criá-los de antemão. A skill `/domain-modeling` (acionada por `/grill-with-docs` e `/improve-codebase-architecture`) os cria quando termos ou decisões forem de fato resolvidos.

## Estrutura

O Rotininha é um repositório de **contexto único**:

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-desenvolvimento-ai-first-e-registro-de-decisoes.md
│   └── ...
├── apps/
└── libs/
```

Os ADRs seguem o formato e a numeração descritos em [`docs/adr/README.md`](../adr/README.md) e no [guia de registro de decisões](../guias/como-registrar-decisao.md), e são escritos em português.

## Use o vocabulário do glossário

Quando o que você produzir nomear um conceito de domínio (título de issue, proposta de refatoração, hipótese, nome de teste), use o termo como definido no `GLOSSARY.md`. Não troque por sinônimos que o glossário evita explicitamente.

Se o conceito que você precisa ainda não estiver no glossário, isso é um sinal: ou você está inventando linguagem que o projeto não usa (reconsidere), ou há uma lacuna real (anote para a `/domain-modeling`).

## Aponte conflitos com ADRs

Se o que você produzir contradizer um ADR existente, diga isso explicitamente em vez de passar por cima em silêncio:

> _Contradiz o ADR-0012 (Clean Architecture com núcleo em libs/core), mas vale reabrir porque…_
