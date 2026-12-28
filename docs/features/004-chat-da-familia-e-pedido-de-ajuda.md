# Feature 004: Chat da família e "Preciso de ajuda"

- **Status:** Rascunho
- **Plataformas:** mobile (Criança e Responsável), web (Responsável)
- **ADRs relacionados:** [0012](../adr/0012-clean-architecture-com-nucleo-em-libs-core.md), [0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md), [0017](../adr/0017-autenticacao-com-better-auth-e-acesso-da-crianca.md), [0021](../adr/0021-erros-problem-json-e-atualizacao-por-polling.md), [0022](../adr/0022-preferencias-de-acessibilidade-persistidas-por-crianca.md). O ADR-0030 (sessão da Criança e Aparelho vinculado) ainda está em `Proposta` no PR #49 e define como a sessão da Criança chega à API.

> Aguardando validação humana. Nenhum código de produto desta spec deve ser escrito enquanto o status for `Rascunho` (ver [README](README.md)).

## Problema

A Criança precisa avisar os Responsáveis quando trava numa Tarefa, sem medo de perder nada (RF15, RN01), e a família precisa de um canal simples entre Responsáveis e Criança (CHAT, RF08, RF18). Sem regras fixas, cada tela decidiria sozinha quem lê o quê, como o pedido de ajuda se liga à Ocorrência e se ele mexe em sementes. Os termos seguem o [GLOSSARY.md](../../GLOSSARY.md) e as regras de Ocorrência e domínio, a [spec 001](001-regras-de-tarefas-e-gamificacao.md).

## Comportamento esperado

### Conversa

- Cada **Criança** tem **uma única Conversa**. Participam dela a Criança e **todos os Responsáveis da Família**, inclusive os que entrarem depois por Convite, que veem todo o histórico (como na [spec 002](002-familia-acesso-e-alertas.md)).
- Não há conversa entre Responsáveis, entre Crianças nem em grupo com a família toda.
- A Criança só vê a própria Conversa. O Responsável escolhe de qual Criança é a Conversa (no protótipo, os botões com avatar no topo de "Conversas").
- A Conversa nasce vazia com a Criança e é apagada junto com ela, de forma definitiva (CA-002-09).

### Mensagem

- Três tipos:
  - **de texto**, escrita pela Criança ou por um Responsável;
  - **rápida**, um texto pronto tocado num botão (ver abaixo);
  - **de sistema**, gerada pelo app, sem autor (pedido de ajuda aberto ou resolvido).
- Texto de 1 a 500 caracteres, sem contar espaços nas pontas. Sem anexo, foto, áudio, edição nem exclusão de mensagem.
- Cada mensagem guarda autor (Criança ou Responsável), texto e instante. A tela mostra o nome do autor e o horário. Mensagens de um Responsável removido continuam com o nome dele (como CA-002-06).
- Ordem cronológica. A Conversa abre com as 50 mensagens mais recentes e carrega as anteriores sob demanda.
- **Envio idempotente:** cada envio leva uma chave gerada pelo cliente. Reenviar com a mesma chave (rede ruim, toque duplo) não duplica a mensagem (RF23).
- Se o envio falhar, a mensagem fica na tela como "não enviada", com o texto preservado e a opção de tentar de novo com a mesma chave (RNF01).

### Mensagens rápidas

- **Da Criança** (lista fixa, botões grandes acima do campo de texto, como no protótipo ChatCrianca): "Preciso de ajuda", "Terminei!", "Já vou" e "Obrigado!".
  - "Preciso de ajuda" abre um Pedido de ajuda (ver abaixo), não é só texto.
  - As outras são só texto. "Terminei!" **não conclui** nenhuma Ocorrência: concluir continua sendo pelo botão da Tarefa.
- **Do Responsável** (lista fixa, chips acima do campo de texto, como no protótipo RespChat): "Já vou aí", "Pode sim!", "Agora não, depois a gente vê" e "Muito bem!".

### Pedido de ajuda

- **Onde nasce:**
  - pelo botão "Preciso de ajuda" da Tarefa (lista de etapas, contagem ou Modo Foco), ligado àquela Ocorrência e à etapa que está na tela, se a Tarefa tiver etapas;
  - pela mensagem rápida "Preciso de ajuda" da Conversa, ligado à Ocorrência Em andamento ou Pausada da Criança iniciada por último no dia; se não houver nenhuma, o pedido fica sem Ocorrência.
- **Em que estados da Ocorrência:** Pendente, Em andamento e Pausada. Em Aguardando confirmação, Concluída, Confirmada ou Não realizada o pedido ligado à Ocorrência é recusado, e a tela não mostra o botão.
- **O que acontece ao pedir:**
  - entra na Conversa uma mensagem de sistema com o contexto: "Ana pediu ajuda em Lição de casa, etapa 2 de 4" (para a Criança: "Você pediu ajuda em Lição de casa");
  - a Conversa abre para a Criança, que pode escrever o que precisa;
  - a Criança vê uma resposta acolhedora na voz do design system, com os nomes dos Responsáveis que leem a Conversa (ex.: "Avisamos Mãe e Pai");
  - o Responsável vê, no topo da Conversa, o cartão "Pedido de ajuda aberto" com Tarefa, etapa e descrição da etapa.
- **Um aberto por vez:** cada Ocorrência tem no máximo um Pedido de ajuda aberto. Pedir de novo enquanto ele está aberto não cria outro pedido nem outra mensagem de sistema. Depois de resolvido, um novo pedido é aceito.
- **Nunca afeta sementes nem o estado** (RN01, spec 001): o estado da Ocorrência, o saldo, as reservas e o relógio de foco ficam como estavam. O único efeito no progresso já está na spec 001: a Ocorrência com pedido de ajuda não rende o bônus de autonomia do dia (1 ponto de domínio em vez de 2, CA-001-11). Esse efeito vale mesmo depois que o pedido é resolvido.
- **Resolver:** qualquer Responsável toca "Resolvido" no cartão. O pedido fecha para todos e entra a mensagem de sistema "Pedido de ajuda resolvido por <nome>". A Criança não resolve pedidos. Resolver também não mexe em sementes nem no estado.

### Modo Foco

- O botão "Preciso de ajuda" fica sempre visível no Modo Foco (spec 001).
- Tocar nele cria o pedido e abre a Conversa. Isso equivale a **sair** do Modo Foco na spec 001: o relógio não conta enquanto a Criança está fora, o estado da Ocorrência não muda, e "Voltar para a tarefa" retoma o relógio de onde parou.
- Enquanto a Criança está no Modo Foco ou numa Sessão de foco, as mensagens novas não aparecem nem são anunciadas; aparecem ao sair (spec 001).

### Atualização por polling

- Seguindo o [ADR-0021](../adr/0021-erros-problem-json-e-atualizacao-por-polling.md): com a Conversa aberta e visível, o cliente pede à API, a cada ~10 s, só as mensagens depois da última que já tem. Com a Conversa fechada, o app em segundo plano ou a aba oculta, não há polling.
- A Conversa também recarrega ao ganhar foco e no pull-to-refresh (mobile).
- Mensagens chegam com até ~10 s de atraso. Não há indicador de "digitando" nem de "lida por".

### Mensagens não lidas

- Cada leitor (cada Responsável e a Criança) tem a própria marca de "lido até". Abrir a Conversa avança só a marca de quem abriu.
- O Responsável vê um ponto de "mensagem nova" no botão da Criança cuja Conversa tem mensagem que ele ainda não leu. A Criança vê o mesmo selo no item "Conversa" do menu.
- O Alerta "nova mensagem" e o Alerta "pedido de ajuda" da central são da issue #26 (ver Fora do escopo).

### Permissões e isolamento

- Só quem participa lê e escreve: a Criança, na própria Conversa; um Responsável, na Conversa de qualquer Criança da **própria Família**.
- Tudo é conferido no `core` com o `Actor`, e todo repositório filtra por `familyId` ([ADR-0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md)). Erros saem em `application/problem+json` com `code` estável.

### Acessibilidade

- Mensagens recebidas são anunciadas ao leitor de tela de forma educada (`aria-live="polite"` no web; anúncio de acessibilidade no mobile), sem mover o foco. A mensagem de sistema do pedido de ajuda também.
- Cada bolha é lida com autor, texto e horário. A distinção entre "minha" e "dos outros" não depende só de cor: há o nome do autor.
- "Preciso de ajuda" tem ícone e texto, além da cor de informação.
- Botões da Criança com alvo de toque `--target-kid`; do Responsável, no mínimo `--target-min`.
- No web: ordem de foco lógica (seletor de Criança, mensagens, respostas rápidas, campo, Enviar), foco visível, Enter envia.
- Respeita as Preferências de acessibilidade da Criança ([ADR-0022](../adr/0022-preferencias-de-acessibilidade-persistidas-por-crianca.md)): tamanho da fonte, contraste, tema, fonte para dislexia e movimento reduzido (sem animação de entrada das bolhas). Com o som desligado, nada toca.
- Só tokens de `libs/design-tokens` e skill `frontend-design` antes de codar as telas ([ADR-0013](../adr/0013-interfaces-com-a-skill-frontend-design.md)).

## Critérios de aceitação

Cada critério vira pelo menos um teste que cita o id no nome. Nenhum está marcado: a spec ainda não foi validada.

### Conversa e mensagens

- [ ] **CA-004-01** **Dado** uma Família com 2 Responsáveis e 1 Criança, **quando** um Responsável envia uma mensagem na Conversa da Criança, **então** o outro Responsável e a Criança a leem, com o nome do autor e o horário.
- [ ] **CA-004-02** **Dado** um Responsável que entrou na Família por Convite depois de uma conversa, **quando** abre a Conversa da Criança, **então** vê as mensagens anteriores à entrada dele.
- [ ] **CA-004-03** **Dado** uma mensagem vazia, só com espaços ou com 501 caracteres, **quando** é enviada, **então** é recusada com `application/problem+json` e um `code` estável, e nada é gravado.
- [ ] **CA-004-04** **Dado** uma mensagem enviada duas vezes com a mesma chave de idempotência, **quando** processada, **então** existe uma única mensagem.
- [ ] **CA-004-05** **Dado** uma Conversa com 120 mensagens, **quando** é aberta, **então** mostra as 50 mais recentes em ordem cronológica, e pedir as anteriores traz as 50 seguintes, sem repetir nenhuma.
- [ ] **CA-004-06** **Dado** um envio que falhou por erro de rede, **quando** a Criança toca em tentar de novo, **então** o texto foi preservado e, se o primeiro envio chegou ao servidor, continua existindo uma única mensagem.
- [ ] **CA-004-07** **Dado** uma Criança com uma Ocorrência Em andamento, **quando** ela toca a mensagem rápida "Terminei!", **então** a mensagem aparece na Conversa e o estado da Ocorrência e o saldo não mudam.
- [ ] **CA-004-08** **Dado** um Responsável removido da Família, **quando** a Conversa é consultada, **então** as mensagens dele continuam com o nome dele.

### Pedido de ajuda

- [ ] **CA-004-09** **Dado** uma Ocorrência Em andamento na etapa 2 de 4, **quando** a Criança toca "Preciso de ajuda" na Tarefa, **então** existe um Pedido de ajuda aberto ligado à Ocorrência e à etapa 2, a Conversa ganha a mensagem de sistema com Tarefa e etapa, e os Responsáveis veem o cartão com a descrição da etapa.
- [ ] **CA-004-10** **Dado** uma Ocorrência Em andamento com saldo de 12 sementes e 3 reservadas, **quando** a Criança pede ajuda e depois um Responsável resolve o pedido, **então** o estado da Ocorrência, o saldo e a reserva são os mesmos de antes.
- [ ] **CA-004-11** **Dado** um Pedido de ajuda numa Ocorrência de Casa, já resolvido, **quando** a Criança conclui essa Ocorrência sem confirmação, **então** recebe as sementes completas da Tarefa e 1 ponto de domínio em Casa, não 2 (a porta `HelpRequests` responde que houve pedido).
- [ ] **CA-004-12** **Dado** um Pedido de ajuda aberto numa Ocorrência, **quando** a Criança pede ajuda de novo nela, **então** continua existindo um único pedido aberto e uma única mensagem de sistema; **quando** o pedido é resolvido e ela pede de novo, **então** um novo pedido é aberto.
- [ ] **CA-004-13** **Dado** uma Ocorrência Pendente ou Pausada, **quando** a Criança pede ajuda, **então** o pedido é aceito e a Ocorrência continua no mesmo estado; **dado** uma Ocorrência Aguardando confirmação, Concluída, Confirmada ou Não realizada, **quando** a Criança pede ajuda ligada a ela, **então** o pedido é recusado.
- [ ] **CA-004-14** **Dado** uma Criança sem Ocorrência Em andamento ou Pausada, **quando** toca "Preciso de ajuda" na Conversa, **então** abre um Pedido de ajuda sem Ocorrência; **dado** duas Ocorrências Em andamento, **então** o pedido se liga à iniciada por último.
- [ ] **CA-004-15** **Dado** um Pedido de ajuda aberto, **quando** um Responsável o resolve, **então** ele fecha para todos e a Conversa ganha "Pedido de ajuda resolvido por <nome>"; **quando** a Criança tenta resolver, **então** a ação é recusada.
- [ ] **CA-004-16** **Dado** uma Tarefa guiada com 8 minutos em foco, **quando** a Criança toca "Preciso de ajuda" no Modo Foco, fica 3 minutos na Conversa e toca "Voltar para a tarefa", **então** o relógio continua dos 8 minutos e a Ocorrência continua Em andamento.

### Atualização e leitura

- [ ] **CA-004-17** **Dado** a Conversa aberta e visível, **quando** passam 30 s, **então** o cliente consultou a API cerca de 3 vezes, pedindo só mensagens depois da última recebida; **quando** a Conversa é fechada ou o app vai para segundo plano, **então** as consultas param.
- [ ] **CA-004-18** **Dado** uma mensagem nova da Criança, **quando** o Responsável A abre a Conversa, **então** o indicador de não lida some para A e continua para o Responsável B, que ainda não a abriu.
- [ ] **CA-004-19** **Dado** a Criança no Modo Foco ou numa Sessão de foco, **quando** chega uma mensagem, **então** ela não aparece nem é anunciada; **quando** a Criança sai do foco, **então** a mensagem aparece.

### Permissões e dados

- [ ] **CA-004-20** **Dado** uma Família com 2 Crianças, **quando** a Criança A tenta ler ou escrever na Conversa da Criança B, **então** a ação é recusada e nada é gravado.
- [ ] **CA-004-21** **Dado** um Responsável da Família A, **quando** tenta ler, escrever ou resolver um pedido na Conversa de uma Criança da Família B, **então** a ação é recusada com `application/problem+json` e nada é gravado.
- [ ] **CA-004-22** **Dado** a exclusão confirmada de uma Criança, **quando** concluída, **então** não resta nenhuma mensagem, Pedido de ajuda nem marca de leitura dela.

### Acessibilidade

- [ ] **CA-004-23** **Dado** um leitor de tela ligado e a Conversa aberta, **quando** chega uma mensagem, **então** ela é anunciada com autor e texto e o foco não sai de onde estava.
- [ ] **CA-004-24** **Dado** a Conversa do Responsável no web, **quando** ele navega só pelo teclado, **então** alcança seletor de Criança, respostas rápidas, campo e Enviar em ordem lógica, com foco visível, e Enter envia a mensagem.
- [ ] **CA-004-25** **Dado** as telas de Conversa da Criança, **quando** renderizadas, **então** cada mensagem rápida tem rótulo de texto e alvo de toque `--target-kid`, e "Preciso de ajuda" tem ícone e texto além da cor.

## Fora do escopo

- **Central de Alertas (issue #26):** gerar, mostrar e resolver os Alertas "pedido de ajuda" e "nova mensagem", o selo de contagem no menu e a resolução automática do Alerta (CA-002-10). Esta spec só deixa os fatos disponíveis por uma porta (pedidos abertos e mensagens novas), como o ADR-0030 fez com o alerta de login pausado.
- Notificação push, som de notificação e tempo real (WebSockets, SSE), descartados no ADR-0021.
- Anexos, fotos, áudio, figurinhas, seletor de emoji, edição e exclusão de mensagem, busca, "digitando" e "lida por".
- Conversa entre Responsáveis, entre Crianças ou em grupo com a família toda.
- Moderação ou filtro de palavras.
- Chat da Criança no web: a Criança só usa o app mobile.

## Impacto técnico

| Camada | Mudança |
|---|---|
| `libs/core/src/domain` (entidades, regras) | Conversa, Mensagem (texto, rápida, de sistema; regra de 1 a 500 caracteres), listas fixas de mensagens rápidas, Pedido de ajuda (aberto/resolvido, um aberto por Ocorrência, estados permitidos da Ocorrência), marca de leitura e permissões por papel |
| `libs/core/src/application` (casos de uso, portas) | Enviar mensagem (idempotente), listar mensagens (cursor e página de 50), pedir ajuda, resolver pedido, marcar como lida, contar não lidas por Criança; portas `ConversationRepository`, `HelpRequestRepository` (implementa também a `HelpRequests` existente do progresso), relógio, idempotência e uma porta de avisos para a #26 |
| `libs/contracts` | Schemas de mensagem, envio (com chave de idempotência), página com cursor, pedido de ajuda com contexto (Tarefa, etapa) e não lidas; códigos de erro novos no problem+json |
| Adaptadores (`apps/web/src/server`) | Tabelas `messages`, `help_requests` e `conversation_reads` com `family_id` e `child_id` em cascata; repositórios Drizzle filtrados por Família; teste de integração de isolamento, idempotência e cascata |
| API (`apps/web/app/api`) | Route Handlers da Conversa por Criança (listar com `after`/`before`, enviar, marcar lida), pedir ajuda e resolver pedido; sessão da Criança só com Aparelho vinculado (ADR-0030) |
| UI web (`libs/ui-web` + telas em `apps/web`) | Tela "Conversas" do Responsável com seletor de Criança, cartão do pedido aberto, respostas rápidas e polling |
| UI mobile (`libs/ui-mobile` + telas em `apps/mobile`) | ChatCrianca (mensagens rápidas, campo, anúncio ao leitor de tela), RespChat, botão "Preciso de ajuda" na Tarefa e no Modo Foco, selo de não lida no menu e polling |

## Perguntas em aberto

1. **Mensagens rápidas da Criança:** a lista fixa ("Preciso de ajuda", "Terminei!", "Já vou", "Obrigado!") serve? "Obrigado!"/"Obrigada!" tem gênero; usar "Valeu!" (neutro) ou escolher pelo cadastro? O Responsável deve poder personalizar a lista?
2. **Respostas rápidas do Responsável:** lista fixa genérica (proposta) ou contextual, mudando quando há pedido de ajuda aberto, como no protótipo?
3. **"Preciso de ajuda" pela Conversa:** ligar à Ocorrência iniciada por último (proposta) ou perguntar à Criança de qual Tarefa se trata? Pedido sem Ocorrência é aceitável?
4. **Pedido de ajuda em Ocorrência Pendente:** permitir antes de "Começar" (proposta: sim, a Criança pode travar antes de iniciar)?
5. **Pedido esquecido aberto:** deve fechar sozinho no fim do dia ou quando a Ocorrência é concluída, ou só um Responsável resolve (proposta)?
6. **Modo Foco:** abrir a Conversa pelo botão de ajuda conta como sair do foco, parando o relógio (proposta), ou o relógio segue correndo?
7. **Não lidas:** marca por leitor (proposta) ou por Família, igual aos Alertas?
8. **Limites:** 500 caracteres por mensagem e página de 50 estão bons? Há limite de mensagens por minuto para evitar rajada da Criança?
9. **Retenção:** o histórico fica guardado até a Criança ser excluída (proposta), ou deve expirar (ex.: 90 dias) pela minimização de dados de menores (RNF02)?
10. **Responsável no mobile:** a área do Responsável no app tem só o chat (spec 002); ele também resolve pedidos de ajuda por lá (proposta: sim)?
