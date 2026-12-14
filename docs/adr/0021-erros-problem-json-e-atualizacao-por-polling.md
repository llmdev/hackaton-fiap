# ADR-0021: Erros da API em problem+json e atualização por polling

- **Status:** Aceita
- **Data:** 2026-12-14
- **Decisores:** time (decidiu no grilling e aceitou em 2026-12-14), redigido por agente

## Contexto

O formato de erro da API estava em "Decisões em aberto". Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) tiram do escopo a sincronização em tempo real (WebSockets). Ainda assim, o chat e o "Preciso de ajuda" precisam chegar ao responsável, e o que muda numa plataforma precisa aparecer na outra ao atualizar (RNF01).

## Decisão

1. **Formato de erro:** toda resposta de erro da API usa `application/problem+json` ([RFC 9457](https://www.rfc-editor.org/rfc/rfc9457)) com os campos `type`, `title`, `status`, `detail` e um `code` estável, vindo do `DomainError` ou do erro de validação.
   - O schema fica em `libs/contracts`.
   - O `api-client` converte a resposta em erro tipado.
   - A UI mostra a mensagem na voz do design system.
2. **Atualização dos dados:** as telas recarregam ao ganhar foco e no pull-to-refresh (mobile).
3. **Polling simples:** o chat e a central de alertas consultam a API a cada ~10 s **só enquanto estão abertos**.

## Alternativas consideradas

- **Formato de erro próprio:** um formato padrão tem melhor suporte de ferramentas e documentação.
- **WebSockets ou Server-Sent Events:** fora do escopo do MVP e mais difícil de operar no serverless da Vercel.

## Consequências

- Mensagens e alertas chegam com até ~10 s de atraso.
- Sensors: testes dos Route Handlers verificando o formato de erro, e testes do `api-client` para a conversão.
- Esta decisão fecha "Formato padrão de erro da API" em `docs/ARQUITETURA.md`.
