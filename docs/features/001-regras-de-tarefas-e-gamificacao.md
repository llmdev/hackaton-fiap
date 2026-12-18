# Feature 001: Regras de tarefas e gamificação

- **Status:** Em andamento
- **Plataformas:** web, mobile (regras no `core`, usadas pelas duas)
- **ADRs relacionados:** [0012](../adr/0012-clean-architecture-com-nucleo-em-libs-core.md), [0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md)

## Problema

Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pedem um motor de regras de tarefas e gamificação (RF22) sem punição (RN01), que separe sementes de domínio de habilidade (RN02) e não gere duplicidade (RN06, RF23). Sem essas regras definidas num só lugar, cada tela inventaria a sua. Os termos seguem o [GLOSSARY.md](../../GLOSSARY.md).

## Comportamento esperado

### Tarefa

- Toda **Tarefa** pertence a **uma única Criança**. "Criar para todas as crianças" gera uma cópia independente para cada uma.
- Campos: título, ícone ou imagem, **Habilidade** (lista fixa), etapas opcionais, recorrência, período, horário opcional, **tempo da tarefa**, forma de confirmação, valor em sementes e permissão de reordenar.
- **Recorrência:** data única, todo dia, ou dias da semana escolhidos. Mensal fica fora do MVP.
- **Período** (manhã, tarde ou noite) é obrigatório. O **horário** (início e fim) é opcional.
- **Valor:** de 1 a 10 sementes.
- **Habilidades** (lista fixa, sem cadastro de novas): Autocuidado, Organização, Estudos, Casa, Convivência e Corpo em movimento.
- Editar uma Tarefa muda só as Ocorrências futuras, a partir do dia seguinte: a de hoje fica como estava, porque pode já estar em andamento. Excluir uma Tarefa encerra as futuras, também a partir do dia seguinte, e preserva o histórico.

### Forma de confirmação

Escolhida no cadastro da Tarefa:

- **Confirmação do responsável:** a criança conclui e a Ocorrência aguarda confirmação.
- **Autônoma:** a criança dá a tarefa por terminada sozinha.
- **Por nível** (padrão, com nível 3): o responsável escolhe o nível a partir do qual a criança faz sozinha. O nível atual da criança naquela Habilidade é avaliado a cada Ocorrência. Abaixo do nível escolhido, pede confirmação.

**Qualquer Responsável** da Família pode confirmar. O histórico registra quem confirmou e quando.

### Tempo da tarefa e Modo Foco

Escolhido no cadastro da Tarefa, um entre três:

- **Sem tempo** (padrão): no "Meu dia", a Tarefa tem só o botão "Terminei". As etapas, se houver, aparecem como lista para marcar.
- **Tarefa guiada:** o responsável define uma **duração** (1 a 120 minutos). "Começar" abre a Tarefa direto no **Modo Foco**.
- **Com tempo máximo:** para atividades como videogame. "Começar" mostra uma contagem simples, sem Modo Foco. Quando o tempo acaba, a criança vê um aviso gentil e os Responsáveis recebem o Alerta "tempo esgotado". Nada é bloqueado e nenhuma semente é tirada.

**Modo Foco** (só em Tarefa guiada):

- Mostra o relógio que esvazia e **uma etapa por vez**.
- Esconde o menu, os avisos de mensagem e de Alertas e as animações de sementes. As mensagens que chegam esperam e aparecem ao sair. O "Preciso de ajuda" fica sempre visível.
- **Pausar** para o relógio. O tempo conta só enquanto a criança está em foco. Ao sair e voltar no mesmo dia, o relógio continua de onde parou.
- A criança pode **sair** a qualquer momento, sem penalidade e sem aviso ao responsável.
- **Tempo mínimo:** opção da Tarefa guiada, marcada pelo responsável. Com ela, a Ocorrência só pode ser concluída depois que a duração inteira rodou. Sem ela, a criança conclui quando terminar.
- Quando o relógio chega ao fim, a tela pergunta "Terminou ou quer mais tempo?". Mais tempo soma 5 minutos.
- O Modo Foco **não rende sementes** nem pontos de domínio. Quem rende é a Tarefa concluída.

### Sessão de foco

- Um Pomodoro livre que a criança usa quando quiser, sem estar ligado a uma Tarefa.
- A criança escolhe o tamanho do **Bloco de foco** entre 3 opções, conforme a idade: até 9 anos, 5, 10 ou 15 minutos; de 10 a 13, 10, 15 ou 25; a partir de 14, 15, 25 ou 40.
- Entre os blocos há uma **pausa guiada** de 5 minutos (respiração ou alongamento curto).
- Um bloco só conta quando o relógio rodou inteiro. A tela mostra o relógio e, embaixo, os blocos já feitos no dia. A contagem zera à meia-noite.
- Segue as mesmas regras de esconder avisos do Modo Foco.
- Não rende sementes. Os Responsáveis veem o total de blocos do dia no painel e podem dar um **Brinde**.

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
- Uma Tarefa **sem horário** pode ter a permissão "a criança pode mudar a ordem". Só essas a criança arrasta. O responsável reordena qualquer Tarefa sem horário.
- **Escolha:** o responsável oferece 2 ou 3 Tarefas para um dia e um período. A criança escolhe uma, que vira Ocorrência normal. As outras somem daquele dia, sem virar Não realizada. As Tarefas oferecidas são Tarefas comuns da criança, com recorrência própria, que acontecem naquele dia e período. Enquanto a criança não escolhe, nenhuma delas vira Ocorrência.

### Sementes

- São creditadas **uma única vez** por Ocorrência, ao chegar a Concluída ou Confirmada.
- **Ajuste de sementes:** crédito ou débito manual feito por um responsável, só para corrigir engano, com motivo obrigatório, autor e data. Nunca é punição.
- **Brinde:** crédito surpresa que um responsável dá por esforço, como blocos de foco conseguidos. De 1 a 10 sementes, com autor e data e motivo opcional. A criança não sabe antes que pode ganhar. Quando o Brinde chega, ela vê "Você ganhou um brinde!". É diferente do Ajuste, que só corrige engano.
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

- [x] **CA-001-01** **Dado** uma Tarefa recorrente às segundas, quartas e sextas, **quando** o calendário de uma semana é gerado, **então** existem exatamente 3 Ocorrências, nesses dias.
- [x] **CA-001-02** **Dado** uma Tarefa editada hoje, **quando** consulto Ocorrências passadas e futuras, **então** só as futuras refletem a edição.
- [x] **CA-001-03** **Dado** uma Tarefa criada "para todas as crianças" numa família com 2 crianças, **quando** ela é salva, **então** existem 2 Tarefas independentes, uma por criança.
- [ ] **CA-001-04** **Dado** uma Tarefa com forma de confirmação "Por nível" no nível 3 e uma criança em Muda naquela Habilidade, **quando** ela conclui a Ocorrência, **então** o estado vai para Aguardando confirmação.
- [ ] **CA-001-05** **Dado** a mesma Tarefa e uma criança em Arbusto, **quando** ela conclui, **então** o estado vai para Concluída e as sementes são creditadas.
- [ ] **CA-001-06** **Dado** uma Ocorrência Aguardando confirmação, **quando** dois responsáveis confirmam ao mesmo tempo, **então** as sementes são creditadas uma única vez e o histórico registra uma confirmação.
- [ ] **CA-001-07** **Dado** uma Ocorrência Aguardando confirmação, **quando** um responsável pede revisão com comentário, **então** ela volta para Pendente com o comentário e nenhuma semente é creditada nem retirada.
- [ ] **CA-001-08** **Dado** uma Ocorrência Pendente no fim do dia, **quando** o dia se encerra, **então** ela vira Não realizada e o saldo e os níveis não mudam.
- [ ] **CA-001-09** **Dado** uma Ocorrência concluída depois do horário, **quando** as sementes são creditadas, **então** o valor é o mesmo da Tarefa.
- [ ] **CA-001-10** **Dado** uma criança que conclui 5 Ocorrências de Casa num dia, sem confirmação e sem ajuda, **quando** o domínio do dia é calculado, **então** ela ganha 2 pontos de domínio em Casa, não 10.
- [ ] **CA-001-11** **Dado** uma criança que pediu ajuda na única Ocorrência de Estudos do dia, **quando** a conclui, **então** recebe as sementes completas e 1 ponto de domínio em Estudos.
- [ ] **CA-001-12** **Dado** uma criança com 20 pontos de domínio, **quando** ganha mais 1, **então** sobe para Arbusto e recebe a conquista de subir de nível.
- [ ] **CA-001-13** **Dado** saldo de 10 sementes, **quando** a criança pede uma Recompensa de 8, **então** 8 ficam reservadas e o saldo disponível vira 2.
- [ ] **CA-001-14** **Dado** saldo disponível de 2, **quando** a criança pede uma Recompensa de 8, **então** o pedido é recusado por saldo insuficiente, com mensagem acolhedora.
- [ ] **CA-001-15** **Dado** um Pedido de troca enviado duas vezes com a mesma chave de idempotência, **quando** processado, **então** existe um único pedido e uma única reserva.
- [ ] **CA-001-16** **Dado** um Pedido de troca recusado, **quando** a recusa é registrada, **então** as sementes reservadas voltam ao saldo disponível.
- [ ] **CA-001-17** **Dado** um ajuste de débito maior que o saldo, **quando** o responsável tenta registrá-lo, **então** ele é rejeitado.
- [ ] **CA-001-18** **Dado** um ajuste sem motivo, **quando** o responsável tenta registrá-lo, **então** ele é rejeitado.
- [x] **CA-001-19** **Dado** uma Escolha com 3 Tarefas, **quando** a criança escolhe uma, **então** só ela vira Ocorrência naquele dia e as outras não aparecem como Não realizadas.
- [x] **CA-001-20** **Dado** uma Tarefa com horário, **quando** a criança tenta reordená-la, **então** a ação é recusada. Uma Tarefa sem horário e sem a permissão de reordenar também é recusada.
- [ ] **CA-001-21** **Dado** uma criança com 30 dias não consecutivos de tarefas concluídas, **quando** as conquistas são avaliadas, **então** ela tem as conquistas de 10 e de 30 dias, mesmo sem nenhuma sequência.
- [ ] **CA-001-22** **Dado** uma Tarefa guiada de 20 minutos com tempo mínimo e 12 minutos já em foco, **quando** a criança tenta concluir, **então** a ação é recusada e a tela mostra quanto falta.
- [ ] **CA-001-23** **Dado** a mesma Tarefa sem tempo mínimo, **quando** a criança conclui aos 12 minutos, **então** a Ocorrência segue a forma de confirmação normal.
- [ ] **CA-001-24** **Dado** uma Tarefa guiada pausada aos 8 minutos, **quando** a criança sai do Modo Foco e volta no mesmo dia, **então** o relógio continua dos 8 minutos.
- [ ] **CA-001-25** **Dado** uma Tarefa com tempo máximo de 60 minutos, **quando** o tempo acaba, **então** a criança vê um aviso, os Responsáveis recebem o Alerta "tempo esgotado", e o saldo não muda.
- [ ] **CA-001-26** **Dado** uma Sessão de foco de 15 minutos interrompida aos 10, **quando** os blocos do dia são contados, **então** ela não conta como bloco feito.
- [ ] **CA-001-27** **Dado** 3 blocos de foco feitos ontem, **quando** chega a meia-noite em America/Sao_Paulo, **então** a contagem do dia volta a 0.
- [ ] **CA-001-28** **Dado** um responsável que dá um Brinde de 5 sementes, **quando** ele é registrado, **então** o saldo aumenta 5, com autor e data, e a criança vê o aviso do brinde.
- [ ] **CA-001-29** **Dado** um Brinde de 0 ou de 11 sementes, **quando** o responsável tenta registrá-lo, **então** ele é rejeitado.

## Fora do escopo

- Telas: cada uma terá a própria spec. Esta spec é o motor de regras no `core` (domínio e casos de uso).
- Recorrência mensal, Tarefas compartilhadas entre crianças e Habilidades criadas pela família.
- Persistência e API: os casos de uso dependem de portas, e os adaptadores vêm nas specs das telas.

## Impacto técnico

| Camada | Mudança |
|---|---|
| `libs/core/src/domain` (entidades, regras) | Tarefa (com tempo da tarefa), Ocorrência (máquina de estados e tempo em foco), Habilidade e Nível, cálculo de domínio, saldo de sementes com reserva, Pedido de troca, Ajuste, Brinde, Escolha, Sessão de foco e Conquistas |
| `libs/core/src/application` (casos de uso, portas) | Casos de uso de criar e editar tarefa, gerar ocorrências, iniciar, pausar, concluir, confirmar, pedir revisão, encerrar o dia, pedir, aprovar e recusar troca, ajustar sementes, dar brinde, registrar tempo em foco, avisar tempo esgotado e registrar bloco de foco; portas de repositório, relógio e idempotência |
| `libs/contracts` | — (nas specs das telas) |
| Adaptadores (`apps/web/src/server`) | — (nas specs das telas) |
| API (`apps/web/src/app/api`) | — |
| UI web (`libs/ui-web` + telas em `apps/web`) | — |
| UI mobile (`libs/ui-mobile` + telas em `apps/mobile`) | — |

## Perguntas em aberto

- Nenhuma. O fuso de referência para o "fim do dia" e para os períodos é **America/Sao_Paulo**, fixo para todas as famílias (decidido no bloco (c) do grilling).
