# Feature 001: Regras de tarefas e gamificação

- **Status:** Rascunho
- **Plataformas:** web, mobile (regras no `core`, usadas pelas duas)
- **ADRs relacionados:** [0012](../adr/0012-clean-architecture-com-nucleo-em-libs-core.md), [0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md)

## Problema

Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pedem um motor de regras de tarefas e gamificação (RF22) sem punição (RN01), que separe sementes de domínio de habilidade (RN02) e não gere duplicidade (RN06, RF23). Sem essas regras definidas num só lugar, cada tela inventaria a sua. Os termos seguem o [GLOSSARY.md](../../GLOSSARY.md).

## Comportamento esperado

### Tarefa

- Toda **Tarefa** pertence a **uma única Criança**. "Criar para todas as crianças" gera uma cópia independente para cada uma.
- Campos: título, ícone ou imagem, **Habilidade** (lista fixa), etapas opcionais, recorrência, período, horário opcional, forma de confirmação, valor em sementes e permissão de reordenar.
- **Recorrência:** data única, todo dia, ou dias da semana escolhidos. Mensal fica fora do MVP.
- **Período** (manhã, tarde ou noite) é obrigatório. O **horário** (início e fim) é opcional.
- **Valor:** de 1 a 10 sementes.
- **Habilidades** (lista fixa, sem cadastro de novas): Autocuidado, Organização, Estudos, Casa, Convivência e Corpo em movimento.
- Editar uma Tarefa muda só as Ocorrências futuras. Excluir uma Tarefa encerra as futuras e preserva o histórico.

### Forma de confirmação

Escolhida no cadastro da Tarefa:

- **Confirmação do responsável:** a criança conclui e a Ocorrência aguarda confirmação.
- **Autônoma:** a criança dá a tarefa por terminada sozinha.
- **Por nível** (padrão, com nível 3): o responsável escolhe o nível a partir do qual a criança faz sozinha. O nível atual da criança naquela Habilidade é avaliado a cada Ocorrência. Abaixo do nível escolhido, pede confirmação.

**Qualquer Responsável** da Família pode confirmar. O histórico registra quem confirmou e quando.

### Ocorrência

```
Pendente ──iniciar──▶ Em andamento ──concluir──▶ Concluída                (sem confirmação)
                         │  ▲                └──▶ Aguardando confirmação ──confirmar──▶ Confirmada
                       pausar retomar                       │
                         ▼  │                          pedir revisão (com comentário)
                        Pausada                             ▼
                                                         Pendente
Fim do dia sem conclusão ──▶ Não realizada
```

- **Atrasada** não é um estado: é um aviso visual quando o horário passou. Concluir atrasada rende as mesmas sementes.
- **Não realizada** é um estado neutro: não tira nada, fica no histórico e não passa para o dia seguinte.
- **Pedir revisão** volta a Ocorrência para Pendente, com o comentário do responsável, sem perda de nada.

### Ordem do "Meu dia" e "Eu escolho"

- A ordem das Tarefas dentro de cada período é definida pelo **responsável**.
- As Tarefas com horário ficam fixas na linha do tempo.
- Uma Tarefa **sem horário** pode ter a permissão "a criança pode mudar a ordem". Só essas a criança arrasta.
- **Escolha:** o responsável oferece 2 ou 3 Tarefas para um dia e um período. A criança escolhe uma, que vira Ocorrência normal. As outras somem daquele dia, sem virar Não realizada.

### Sementes

- São creditadas **uma única vez** por Ocorrência, ao chegar a Concluída ou Confirmada.
- **Ajuste de sementes:** crédito ou débito manual feito por um responsável, só para corrigir engano, com motivo obrigatório, autor e data. Nunca é punição.
- O saldo nunca fica negativo.
- **Pedido de troca:**
  1. a criança pede uma Recompensa;
  2. as sementes ficam **reservadas** (saem do saldo disponível);
  3. um responsável aprova (débito) ou recusa (devolução).

  Só é aceito com saldo disponível suficiente, e pedidos repetidos não reservam em dobro.

### Domínio de habilidade

- Cada criança tem um **Nível de habilidade** por Habilidade: **Broto (1) → Muda (2) → Arbusto (3) → Árvore (4) → Floresta (5)**.
- **Pontos de domínio**, no máximo uma vez por dia por Habilidade:
  - **2 pontos** se, no dia, a criança concluiu ao menos uma Ocorrência daquela Habilidade sem confirmação e sem pedir ajuda;
  - **1 ponto** se concluiu ao menos uma Ocorrência dela de outra forma;
  - **0 pontos** se não concluiu nenhuma.
- **Limites:** Muda com 7, Arbusto com 21, Árvore com 45 e Floresta com 80 pontos de domínio.
- O nível **nunca cai**.
- **Pedir ajuda** nunca afeta sementes nem o estado da Ocorrência. Só deixa de render o bônus de autonomia do dia.

### Conquistas

- São marcos automáticos, de uma lista fixa:
  - primeira tarefa concluída;
  - primeira tarefa sem ajuda;
  - subir de nível numa Habilidade;
  - primeira troca na loja;
  - 10, 30 e 100 dias (no total, não em sequência) com ao menos uma tarefa concluída.
- Não rendem sementes e nunca se perdem.

## Critérios de aceitação

- [ ] **Dado** uma Tarefa recorrente às segundas, quartas e sextas, **quando** o calendário de uma semana é gerado, **então** existem exatamente 3 Ocorrências, nesses dias.
- [ ] **Dado** uma Tarefa editada hoje, **quando** consulto Ocorrências passadas e futuras, **então** só as futuras refletem a edição.
- [ ] **Dado** uma Tarefa criada "para todas as crianças" numa família com 2 crianças, **quando** ela é salva, **então** existem 2 Tarefas independentes, uma por criança.
- [ ] **Dado** uma Tarefa com forma de confirmação "Por nível" no nível 3 e uma criança em Muda naquela Habilidade, **quando** ela conclui a Ocorrência, **então** o estado vai para Aguardando confirmação.
- [ ] **Dado** a mesma Tarefa e uma criança em Arbusto, **quando** ela conclui, **então** o estado vai para Concluída e as sementes são creditadas.
- [ ] **Dado** uma Ocorrência Aguardando confirmação, **quando** dois responsáveis confirmam ao mesmo tempo, **então** as sementes são creditadas uma única vez e o histórico registra uma confirmação.
- [ ] **Dado** uma Ocorrência Aguardando confirmação, **quando** um responsável pede revisão com comentário, **então** ela volta para Pendente com o comentário e nenhuma semente é creditada nem retirada.
- [ ] **Dado** uma Ocorrência Pendente no fim do dia, **quando** o dia se encerra, **então** ela vira Não realizada e o saldo e os níveis não mudam.
- [ ] **Dado** uma Ocorrência concluída depois do horário, **quando** as sementes são creditadas, **então** o valor é o mesmo da Tarefa.
- [ ] **Dado** uma criança que conclui 5 Ocorrências de Casa num dia, sem confirmação e sem ajuda, **quando** o domínio do dia é calculado, **então** ela ganha 2 pontos de domínio em Casa, não 10.
- [ ] **Dado** uma criança que pediu ajuda na única Ocorrência de Estudos do dia, **quando** a conclui, **então** recebe as sementes completas e 1 ponto de domínio em Estudos.
- [ ] **Dado** uma criança com 20 pontos de domínio, **quando** ganha mais 1, **então** sobe para Arbusto e recebe a conquista de subir de nível.
- [ ] **Dado** saldo de 10 sementes, **quando** a criança pede uma Recompensa de 8, **então** 8 ficam reservadas e o saldo disponível vira 2.
- [ ] **Dado** saldo disponível de 2, **quando** a criança pede uma Recompensa de 8, **então** o pedido é recusado por saldo insuficiente, com mensagem acolhedora.
- [ ] **Dado** um Pedido de troca enviado duas vezes com a mesma chave de idempotência, **quando** processado, **então** existe um único pedido e uma única reserva.
- [ ] **Dado** um Pedido de troca recusado, **quando** a recusa é registrada, **então** as sementes reservadas voltam ao saldo disponível.
- [ ] **Dado** um ajuste de débito maior que o saldo, **quando** o responsável tenta registrá-lo, **então** ele é rejeitado.
- [ ] **Dado** um ajuste sem motivo, **quando** o responsável tenta registrá-lo, **então** ele é rejeitado.
- [ ] **Dado** uma Escolha com 3 Tarefas, **quando** a criança escolhe uma, **então** só ela vira Ocorrência naquele dia e as outras não aparecem como Não realizadas.
- [ ] **Dado** uma Tarefa com horário, **quando** a criança tenta reordená-la, **então** a ação é recusada. Uma Tarefa sem horário e sem a permissão de reordenar também é recusada.
- [ ] **Dado** uma criança com 30 dias não consecutivos de tarefas concluídas, **quando** as conquistas são avaliadas, **então** ela tem as conquistas de 10 e de 30 dias, mesmo sem nenhuma sequência.

## Fora do escopo

- Telas: cada uma terá a própria spec. Esta spec é o motor de regras no `core` (domínio e casos de uso).
- Recorrência mensal, Tarefas compartilhadas entre crianças e Habilidades criadas pela família.
- Persistência e API: os casos de uso dependem de portas, e os adaptadores vêm nas specs das telas.

## Impacto técnico

| Camada | Mudança |
|---|---|
| `libs/core/src/domain` (entidades, regras) | Tarefa, Ocorrência (máquina de estados), Habilidade e Nível, cálculo de domínio, saldo de sementes com reserva, Pedido de troca, Ajuste, Escolha e Conquistas |
| `libs/core/src/application` (casos de uso, portas) | Casos de uso de criar e editar tarefa, gerar ocorrências, iniciar, pausar, concluir, confirmar, pedir revisão, encerrar o dia, pedir, aprovar e recusar troca, e ajustar sementes; portas de repositório, relógio e idempotência |
| `libs/contracts` | — (nas specs das telas) |
| Adaptadores (`apps/web/src/server`) | — (nas specs das telas) |
| API (`apps/web/src/app/api`) | — |
| UI web (`libs/ui-web` + telas em `apps/web`) | — |
| UI mobile (`libs/ui-mobile` + telas em `apps/mobile`) | — |

## Perguntas em aberto

- Nenhuma. O fuso de referência para o "fim do dia" e para os períodos é **America/Sao_Paulo**, fixo para todas as famílias (decidido no bloco (c) do grilling).
