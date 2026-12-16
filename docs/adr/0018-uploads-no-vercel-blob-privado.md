# ADR-0018: Uploads de imagem no Vercel Blob privado

- **Status:** Aceita
- **Data:** 2026-12-14
- **Decisores:** time (decidiu no grilling e aceitou em 2026-12-14), redigido por agente

## Contexto

Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) citam foto da família e imagens grandes nas tarefas. O Neon ([ADR-0016](0016-postgres-neon-drizzle-e-isolamento-por-familia.md)) só armazena dados, não arquivos. Fotos de crianças são dados de menores, sujeitos à minimização da LGPD (RNF02).

## Decisão

1. **Armazenamento:** **Vercel Blob** num store **privado**. O modo de acesso é definido na criação do store e não muda depois.
2. **Leitura:** as imagens são servidas pela nossa API, que confere a família do `Actor`, ou por URL assinada de curta duração. Nenhuma URL pública permanente.
3. **O que pode subir:** foto da família, foto de perfil da criança e imagem de tarefa ou recompensa. Nada mais.
4. **Quem pode subir:** só responsáveis.
5. **Limites:** JPEG, PNG ou WebP de até 2 MB. Os metadados EXIF (incluindo localização) são removidos antes de gravar.
6. **Remoção:** ao apagar a entidade, o arquivo é apagado junto.
7. **Sem upload:** quando não houver imagem enviada, usa-se a biblioteca de ícones e avatares do design system.
8. **Porta:** o `core` declara uma porta de armazenamento de arquivos. O adaptador do Vercel Blob fica em `apps/web/src/server/infrastructure`.

## Alternativas consideradas

- **Sem upload (só ícones e avatares pré-definidos):** mais simples e com menos dados de menores, mas o time quer fotos e imagens reais.
- **Store público do Vercel Blob:** URLs difíceis de adivinhar, mas permanentes e abertas a quem as obtiver. Inadequado para fotos de crianças.
- **Supabase Storage ou S3:** exigiriam mais um provedor, e o deploy já é na Vercel.

## Consequências

- Exibir uma imagem exige passar pela API ou gerar URL assinada, o que dá um passo a mais na UI.
- Em desenvolvimento local, o adaptador precisa de um token do Blob ou de uma implementação local da porta.
- Sensors: testes de integração para tipo e tamanho inválidos, upload por criança (proibido) e leitura por outra família (proibida).
