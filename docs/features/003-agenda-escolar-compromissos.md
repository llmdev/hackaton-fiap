# Feature 003: Agenda escolar (Compromissos: provas, entregas e eventos)

- **Status:** Rascunho
- **Plataformas:** web (Responsável cadastra e vê no painel semanal), mobile (Criança vê no "Meu dia")
- **ADRs relacionados:** [0012](../adr/0012-clean-architecture-com-nucleo-em-libs-core.md), [0013](../adr/0013-interfaces-com-a-skill-frontend-design.md), [0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md), [0021](../adr/0021-erros-problem-json-e-atualizacao-por-polling.md), [0022](../adr/0022-preferencias-de-acessibilidade-persistidas-por-crianca.md), [0029](../adr/0029-persistencia-de-tarefas-ocorrencias-e-escolhas.md). O [ADR-0030](../adr/0030-sessao-da-crianca-aparelho-vinculado-e-padrao.md) (sessão da Criança e Aparelho vinculado) ainda está em `Proposta` e define como a sessão da Criança chega à API.

> Rascunho escrito por agente a partir da issue #24. Precisa de validação humana antes de qualquer código: cada pergunta em aberto traz uma proposta de resposta, e o corpo da spec já segue essas propostas.

## Problema

A rotina escolar chega solta (bilhete, grupo de mensagens, agenda de papel) e não aparece junto das Tarefas do dia. Os Responsáveis precisam registrar provas, entregas e eventos num só lugar e a Criança precisa vê-los na mesma linha do tempo da rotina, sem que isso vire cobrança (RF06, RN08, RF21, RN01). Os termos seguem o [GLOSSARY.md](../../GLOSSARY.md); período, horário e fuso seguem a [spec 001](001-regras-de-tarefas-e-gamificacao.md).

## Comportamento esperado

### O que é um Compromisso

- **Compromisso** é um item informativo da agenda: a Criança **não executa**, não conclui, não confirma e **não ganha nem perde Sementes** nem pontos de domínio por ele. Não tem estado nem histórico, ao contrário da Ocorrência.
- **Tipos** (lista fixa, sem cadastro de novos), cada um com ícone, cor e **rótulo de texto** próprios, como no protótipo Painel:
  - **Prova:** avaliação escolar (ex.: "Prova de Matemática").
  - **Entrega:** trabalho, material ou autorização que precisa ser levado ou entregue (ex.: "Entrega da maquete").
  - **Evento:** acontecimento da escola ou da Família (ex.: "Reunião de pais", "Natação", "Almoço na vó").
- **Campos:**
  - tipo (obrigatório);
  - título, de 1 a 80 caracteres, sem contar espaços nas pontas (obrigatório);
  - observação opcional, até 280 caracteres (ex.: "Capítulos 3 e 4", "Levar tênis");
  - data (obrigatória);
  - período, manhã, tarde ou noite (obrigatório), como na Tarefa;
  - horário opcional: início, e fim opcional, que precisa ser depois do início;
  - recorrência: data única (padrão) ou toda semana nos dias escolhidos, com data de término opcional;
  - **para quem:** "Família toda" ou uma ou mais Crianças escolhidas.
- O ícone vem do tipo; não há escolha de ícone nem imagem no MVP.
- Datas e períodos seguem o fuso **America/Sao_Paulo** (spec 001).

### Para quem: Família toda ou Crianças escolhidas

- Ao contrário da Tarefa (uma cópia por Criança), o Compromisso é **um registro só**, porque não tem estado por Criança.
- **Família toda:** aparece para todas as Crianças da Família, inclusive as cadastradas depois.
- **Crianças escolhidas:** aparece só para elas. Toda Criança escolhida precisa ser da Família do Responsável.

### Quem cria, edita e exclui

- **Qualquer Responsável** da Família cria, edita e exclui Compromissos, **no web**. Todos têm as mesmas permissões (RN03).
- A **Criança só vê** os Compromissos dela. Qualquer tentativa da Criança de criar, editar ou excluir é recusada no `core` (como CA-002-07).
- **Editar** muda o Compromisso em todas as datas, passadas e futuras, porque não há estado a preservar. Editar a Criança escolhida tira o Compromisso de quem saiu da lista e põe em quem entrou.
- **Excluir** pede confirmação e apaga o Compromisso de forma definitiva, em todas as datas.
- Onde: botão "Novo compromisso" na barra da Agenda do painel semanal; tocar num Compromisso da Agenda abre a edição. O formulário é uma página própria do web (não há tela no protótipo: ela passa pela skill `frontend-design` antes de codar).

### Na linha do tempo do "Meu dia" (Criança, mobile)

- Os Compromissos do dia aparecem no **período** deles, na mesma linha do tempo das Tarefas (RN08), como os itens "Prova de Matemática" e "Jantar em família" do protótipo MeuDia.
- Com horário, ficam fixos na posição do horário; sem horário, aparecem no topo do período. A Criança não os reordena.
- Visual distinto da Tarefa: ícone e rótulo do tipo ("Prova", "Entrega", "Evento"), sem botão "Começar" ou "Terminei", sem Sementes e sem marca de feito. Um Evento da Família toda mostra a marca "Família".
- Um Compromisso **nunca** é a atividade em destaque ("Agora"): o destaque continua sendo uma Ocorrência.
- Depois do horário (ou do período, se não houver horário), o Compromisso fica com aparência de passado, sem aviso de atraso nem tom de cobrança.
- **Vem aí:** no topo do "Meu dia", a Criança vê as Provas e Entregas dos **próximos 3 dias** (sem contar hoje), com o dia por extenso ("Amanhã: Entrega da maquete", "Sexta: Prova de Ciências"). Eventos não entram no "Vem aí". Sem nenhum, a seção não aparece.
- No Modo Foco e na Sessão de foco, nada sobre Compromissos aparece nem é anunciado (spec 001).
- Os dados recarregam ao abrir o "Meu dia", ao ganhar foco e no pull-to-refresh, sem polling ([ADR-0021](../adr/0021-erros-problem-json-e-atualizacao-por-polling.md)).

### No painel semanal do Responsável (web, issue #23)

- A Agenda do painel mostra, na semana e na Criança escolhidas, os Compromissos dela (os da Família toda e os em que ela foi escolhida), como no protótipo Painel:
  - com horário, um bloco na grade do dia, na altura do horário (sem fim, o bloco tem a altura de 30 minutos);
  - sem horário, na linha "Dia todo";
  - cor por tipo e legenda (Prova, Entrega, Evento), com o título sempre escrito no bloco.
- Compromissos **não contam** no progresso do dia (anel, "3 de 5") nem no resumo "x de y tarefas feitas". Um dia só com Compromissos continua "livre" de Tarefas.
- Um Compromisso passado **não** fica marcado como "feito": não há estado. (No protótipo, "Natação" aparece como feita; esta spec corrige isso.)

### Lembretes

- **Sem notificação push, e-mail ou som no MVP** (como na spec 004). O lembrete é o "Vem aí" do "Meu dia" e a própria Agenda do painel.
- Compromissos não geram Alerta na central (#26).

### Relação com Tarefas

- Um Compromisso **nunca vira Tarefa nem Ocorrência** sozinho, e uma Tarefa nunca vira Compromisso.
- **Atalho "Criar tarefa de estudo"** na tela de uma Prova ou Entrega já salva: abre o formulário de Nova tarefa **pré-preenchido** (título "Estudar para <título>" ou "Preparar <título>", Habilidade Estudos, data única no dia anterior ao Compromisso, período tarde e a mesma Criança; com "Família toda", vale a opção "para todas as crianças" da spec 001). O Responsável revisa e salva.
- A Tarefa criada pelo atalho é uma **Tarefa comum, sem vínculo**: editar ou excluir o Compromisso não mexe nela, e vice-versa.

### Isolamento e exclusão da Criança

- Todo caso de uso recebe o `Actor` e confere a permissão no `core`; todo repositório filtra por `familyId` ([ADR-0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md)). Erros saem em `application/problem+json` com `code` estável.
- **Excluir uma Criança** (CA-002-09): ela sai de todos os Compromissos em que foi escolhida. Um Compromisso que fica sem nenhuma Criança é apagado. Compromissos da Família toda continuam para as outras Crianças.

### Acessibilidade

- O tipo nunca depende só da cor: há ícone e rótulo de texto em todo lugar (Meu dia, Vem aí, painel e legenda).
- No "Meu dia", cada Compromisso é lido pelo leitor de tela com tipo, título, horário ou período e, se houver, a observação (ex.: "Prova: Prova de Matemática, hoje às 14:00, tarde"). Não é anunciado como botão de ação.
- No painel, cada bloco da Agenda tem nome acessível com tipo, título, dia e horário, é alcançável pelo teclado e abre a edição com Enter.
- O formulário do web tem rótulos visíveis, ordem de foco lógica e mensagens de erro ligadas ao campo (`aria-describedby`); Enter salva.
- Alvos de toque da Criança com `--target-kid`; do Responsável, no mínimo `--target-min`.
- Respeita as Preferências de acessibilidade da Criança ([ADR-0022](../adr/0022-preferencias-de-acessibilidade-persistidas-por-crianca.md)): tamanho da fonte, contraste, tema, fonte para dislexia e movimento reduzido. No modo simples, os Compromissos continuam na linha do tempo e o "Vem aí" mostra só o mais próximo.
- Voz do design system, sem pressão: nada de contagem regressiva nem alarme ("Amanhã tem prova de Ciências", e não "Faltam 18 horas!").
- Só tokens de `libs/design-tokens` e skill `frontend-design` antes de codar as telas ([ADR-0013](../adr/0013-interfaces-com-a-skill-frontend-design.md)).

## Critérios de aceitação

Cada critério vira pelo menos um teste que cita o id no nome. Nenhum está marcado: a implementação ainda não começou.

### Cadastro e validação

- [ ] **CA-003-01** **Dado** um Responsável, **quando** cria uma Prova com título, data, período tarde, horário 14:00 e a Criança Ana, **então** o Compromisso é gravado na Família dele e aparece para Ana naquela data, e não aparece para as outras Crianças.
- [ ] **CA-003-02** **Dado** um Compromisso com título vazio, só com espaços ou com 81 caracteres, observação com 281 caracteres, tipo fora da lista, data inválida, sem período, ou horário de fim antes do início, **quando** é salvo, **então** é recusado com `application/problem+json` e um `code` estável, e nada é gravado.
- [ ] **CA-003-03** **Dado** um Evento "Família toda" numa Família com 2 Crianças, **quando** uma terceira Criança é cadastrada, **então** o Evento aparece para as três.
- [ ] **CA-003-04** **Dado** um Evento semanal às terças, de 1º a 31 de março, **quando** a agenda de março é consultada, **então** ele aparece em todas as terças desse intervalo e em nenhum outro dia; **dado** um semanal sem data de término, **então** continua aparecendo nas semanas seguintes.
- [ ] **CA-003-05** **Dado** uma Prova escolhida para Ana, **quando** um Responsável a edita para Theo, **então** ela some da agenda de Ana e aparece na de Theo, em todas as datas.
- [ ] **CA-003-06** **Dado** um Compromisso semanal, **quando** um Responsável o exclui e confirma, **então** ele some de todas as datas, passadas e futuras.

### Permissões e isolamento

- [ ] **CA-003-07** **Dado** uma sessão de Criança, **quando** ela tenta criar, editar ou excluir um Compromisso, **então** a ação é recusada e nada é gravado.
- [ ] **CA-003-08** **Dado** um Responsável da Família A, **quando** tenta ler, editar ou excluir um Compromisso da Família B, ou criar um escolhendo uma Criança da Família B, **então** a ação é recusada com `application/problem+json` e nada é gravado.
- [ ] **CA-003-09** **Dado** uma Família com 2 Crianças e uma Prova só de Ana, **quando** Theo consulta o "Meu dia" daquela data, **então** a Prova não aparece para ele.
- [ ] **CA-003-10** **Dado** um Compromisso só de Ana, outro de Ana e Theo e um da Família toda, **quando** a exclusão de Ana é confirmada, **então** o primeiro é apagado, o segundo continua só para Theo e o terceiro continua para as Crianças restantes, e nenhum registro aponta para Ana.

### "Meu dia" da Criança

- [ ] **CA-003-11** **Dado** um dia com Tarefas e uma Prova às 14:00 na tarde, **quando** a Criança abre o "Meu dia", **então** a Prova aparece na tarde, na posição do horário, com ícone e rótulo "Prova", sem botão de ação, sem Sementes e sem marca de feito.
- [ ] **CA-003-12** **Dado** uma Entrega sem horário na manhã e uma Tarefa reordenável na manhã, **quando** a Criança abre o "Meu dia", **então** a Entrega aparece no topo da manhã e a Criança não consegue movê-la.
- [ ] **CA-003-13** **Dado** um dia com uma Prova e uma Ocorrência Pendente, **quando** o "Meu dia" escolhe a atividade em destaque, **então** o destaque é a Ocorrência, nunca o Compromisso.
- [ ] **CA-003-14** **Dado** hoje quarta, uma Entrega na quinta, uma Prova no sábado, uma Prova na segunda seguinte e um Evento na quinta, **quando** a Criança abre o "Meu dia", **então** o "Vem aí" mostra a Entrega de quinta e a Prova de sábado, nessa ordem, e não mostra a Prova de segunda nem o Evento; **dado** nenhuma Prova ou Entrega nos próximos 3 dias, **então** o "Vem aí" não aparece.
- [ ] **CA-003-15** **Dado** um Compromisso cujo horário já passou, **quando** o "Meu dia" é exibido, **então** ele aparece como passado, sem aviso de atraso, e o saldo de Sementes e os níveis da Criança não mudam por causa dele.
- [ ] **CA-003-16** **Dado** a Criança no Modo Foco ou numa Sessão de foco, **quando** chega a hora de um Compromisso, **então** nada sobre ele aparece nem é anunciado até ela sair do foco.

### Painel semanal do Responsável

- [ ] **CA-003-17** **Dado** uma semana com uma Prova às 13:00, uma Entrega sem horário e um Evento da Família toda, **quando** o Responsável abre o painel da Criança, **então** a Prova aparece como bloco na grade às 13:00, a Entrega na linha "Dia todo" e o Evento na grade, cada um com a cor e o rótulo do tipo e com o título escrito.
- [ ] **CA-003-18** **Dado** um dia com 2 Tarefas feitas de 4 e 3 Compromissos, **quando** o painel calcula o progresso, **então** o dia mostra "2 de 4" e o resumo da semana não conta os Compromissos.
- [ ] **CA-003-19** **Dado** um Evento da Família toda, **quando** o Responsável alterna entre as Crianças no painel, **então** o Evento aparece na Agenda de cada uma.

### Relação com Tarefas

- [ ] **CA-003-20** **Dado** uma Prova de Ana na sexta, **quando** o Responsável usa "Criar tarefa de estudo", **então** o formulário de Nova tarefa abre com o título "Estudar para <título>", Habilidade Estudos, data única na quinta, período tarde e Ana; **quando** ele salva e depois exclui a Prova, **então** a Tarefa continua existindo, sem mudança.

### Acessibilidade

- [ ] **CA-003-21** **Dado** um leitor de tela ligado no "Meu dia", **quando** o foco chega a um Compromisso, **então** ele é lido com tipo, título e horário ou período, e não como botão.
- [ ] **CA-003-22** **Dado** o painel e o formulário de Compromisso no web, **quando** o Responsável navega só pelo teclado, **então** alcança "Novo compromisso", cada bloco da Agenda (que abre a edição com Enter) e todos os campos do formulário em ordem lógica, com foco visível, e cada erro de validação fica ligado ao campo.
- [ ] **CA-003-23** **Dado** as telas com Compromissos (Meu dia, Vem aí e Agenda do painel), **quando** renderizadas, **então** todo Compromisso tem ícone e rótulo de texto do tipo além da cor, e os itens tocáveis da Criança têm alvo `--target-kid`.

## Fora do escopo

- Notificação push, e-mail, som ou alarme de lembrete; Alerta de Compromisso na central (#26).
- Cadastro ou edição de Compromissos no app mobile (pelo Responsável ou pela Criança). O Responsável no mobile não ganha tela de agenda nesta spec.
- Importação de agenda da escola, integração com Google Calendar, iCal ou outro calendário, e exportação.
- Recorrência mensal, a cada N semanas, exceções numa data de uma série ("só nesta terça") e Compromisso de vários dias.
- Vínculo entre Compromisso e Tarefa (a Tarefa do atalho é independente), nota da prova, checklist de material ou anexos (foto do bilhete, PDF).
- Escolha de ícone ou imagem por Compromisso e tipos personalizados.
- Contagem de Compromissos em Conquistas, Habilidades ou Sementes.
- Calendário mensal; a visão é a semana do painel (#23) e o dia do "Meu dia".

## Impacto técnico

| Camada | Mudança |
|---|---|
| `libs/core/src/domain` (entidades, regras) | Compromisso (sugestão de nome em código: `Appointment`, com tipos `exam`, `due` e `event`): validação de título, observação, período e horário; alcance "Família toda" ou lista de Crianças; recorrência (data única ou dias da semana com término), reaproveitando o que der da recorrência da Tarefa; regra "em que datas aparece para a Criança X"; regra do "Vem aí" (Provas e Entregas dos próximos 3 dias); permissões por papel |
| `libs/core/src/application` (casos de uso, portas) | Criar, editar, excluir, listar por Criança e intervalo de datas (painel e "Meu dia"), "Vem aí", tirar a Criança dos Compromissos ao excluí-la; porta `AppointmentRepository`; o "Meu dia" e o painel passam a juntar Ocorrências e Compromissos numa linha do tempo, sem misturar no progresso |
| `libs/contracts` | Schemas de Compromisso (criação, edição, leitura, item da linha do tempo com `kind`) e códigos de erro novos no problem+json |
| Adaptadores (`apps/web/src/server`) | Tabela `appointments` com `family_id` (cascata) e tabela de ligação com `child_id` (cascata); a exclusão da Criança apaga, na mesma transação, os Compromissos que ficaram sem Criança. Teste de integração de isolamento e cascata. Se a modelagem pedir uma escolha nova (ex.: jsonb ou tabela de ligação), registrar ADR como o 0029 |
| API (`apps/web/app/api`) | Route Handlers de Compromissos (CRUD para o Responsável) e inclusão dos Compromissos na resposta do "Meu dia" e do painel; sessão da Criança só com Aparelho vinculado (ADR-0030) |
| UI web (`libs/ui-web` + telas em `apps/web`) | Formulário de Compromisso (página nova, via `frontend-design`), botão "Novo compromisso" e blocos de Compromisso na Agenda do painel (#23), atalho "Criar tarefa de estudo" que pré-preenche a Nova tarefa |
| UI mobile (`libs/ui-mobile` + telas em `apps/mobile`) | Item de Compromisso na linha do tempo do "Meu dia" (o `Timeline` do DS já tem `kind` prova/evento) e seção "Vem aí" |

## Perguntas em aberto

Cada pergunta traz uma proposta. O corpo da spec já segue as propostas; a validação humana confirma ou troca cada uma.

1. **Tipos de Compromisso:** só Prova, Entrega e Evento, ou também outros (ex.: "Passeio", "Aula extra")?
   *Proposta:* lista fixa com os três tipos dos requisitos e do protótipo. "Evento" cobre escola e Família.
2. **Para quem:** o Compromisso é por Criança (cópia por Criança, como a Tarefa) ou pode ser da Família toda?
   *Proposta:* um registro com alcance "Família toda" (inclui Crianças cadastradas depois) ou uma lista de Crianças escolhidas, como pedem RF06 e RN08. Não há estado por Criança, então não precisa de cópia.
3. **Recorrência:** só data única, ou também repetição?
   *Proposta:* data única ou toda semana nos dias escolhidos, com término opcional (cobre "Natação às terças"). Sem exceções numa data da série; editar muda todas as datas.
4. **Período e horário:** o período é obrigatório e o horário opcional, como na Tarefa?
   *Proposta:* sim. Sem horário, o Compromisso vai para o topo do período no "Meu dia" e para "Dia todo" no painel.
5. **Lembretes:** há push ou aviso fora do app?
   *Proposta:* não no MVP. O lembrete é o "Vem aí" do "Meu dia", com Provas e Entregas dos próximos 3 dias. A antecedência é fixa, sem configuração por Compromisso.
6. **Eventos no "Vem aí":** entram também?
   *Proposta:* não. Eventos aparecem só no dia, para o "Vem aí" não virar lista longa e ficar com o que pede preparo.
7. **"Estudar para a prova":** o Compromisso cria uma Tarefa?
   *Proposta:* não automaticamente. Há o atalho "Criar tarefa de estudo", que só pré-preenche a Nova tarefa (dia anterior, tarde, Estudos). A Tarefa é independente do Compromisso.
8. **Responsável no mobile:** cadastra ou vê Compromissos pelo app?
   *Proposta:* não nesta spec. O cadastro é só no web, como pede a issue; uma agenda no mobile do Responsável pode virar outra issue.
9. **Exclusão da Criança:** o que acontece com Compromissos compartilhados?
   *Proposta:* a Criança sai da lista; o Compromisso que fica sem nenhuma Criança é apagado; os da Família toda continuam.
10. **Compromisso no passado:** o painel marca como "feito", como no protótipo ("Natação")?
    *Proposta:* não. Compromisso não tem estado; o passado só fica com aparência de passado. O protótipo deve ser ajustado.
11. **Cadastro com data no passado:** é aceito?
    *Proposta:* sim, sem aviso (serve para registrar algo esquecido). Não muda Sementes nem progresso.
12. **Onde cadastrar no web:** há item "Agenda" no menu?
    *Proposta:* não. "Novo compromisso" fica na barra da Agenda do painel semanal (#23) e a edição abre ao tocar no bloco. O formulário é uma página nova, desenhada com a skill `frontend-design`.
