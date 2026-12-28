# Rotininha

Plataforma que organiza a rotina familiar e escolar de crianças e adolescentes, sem punição, com o responsável gerenciando pela web e a criança executando pelo app.

## Linguagem

### Pessoas e família

**Família**:
O grupo que compartilha uma rotina: um ou mais **Responsáveis** e uma ou mais **Crianças**. Nenhum dado é visível fora da própria família.
_Evite_: casa, conta, grupo

**Responsável**:
Adulto que gerencia a **Família**, com as mesmas permissões que qualquer outro responsável dela.
_Evite_: pai, mãe, gestor, administrador, tutor

**Criança**:
Membro da **Família** de 6 a 18 anos que executa a rotina pelo app e nunca realiza ações administrativas.
_Evite_: filho, dependente, aluno, usuário

**Convite**:
Código ou link de uso único, válido por 7 dias, com que um **Responsável** traz outro para a **Família** com as mesmas permissões.
_Evite_: convite por e-mail, compartilhamento

**Preferências de acessibilidade**:
Ajustes de leitura, cor, movimento e som de uma **Criança**, guardados com ela e reaplicados em qualquer **Aparelho vinculado**.
_Evite_: configurações, tema (o conjunto)

### Acesso

**Aparelho vinculado**:
Celular em que um **Responsável** entrou e autorizou o uso pelas **Crianças** da **Família**. É o único lugar onde uma criança consegue entrar.
_Evite_: dispositivo registrado, device

**Padrão de desenho**:
Sequência de pontos numa grade 3×3, definida pelo **Responsável**, que a **Criança** desenha para entrar num **Aparelho vinculado**.
_Evite_: senha, PIN, pattern

**Entrar sem desenho**:
Preferência de uma **Criança** em que o app abre direto na área dela num **Aparelho vinculado**, sem pedir o **Padrão de desenho**.
_Evite_: login automático, sessão do pai

### Rotina

**Tarefa**:
Definição de algo que uma única **Criança** executa, com **Habilidade**, recorrência, horário, nível de confirmação e valor em **Sementes**. Não tem estado próprio: quem tem estado é cada **Ocorrência**. Criar "para todas as crianças" gera uma cópia independente para cada uma.
_Evite_: atividade, missão, item, to-do

**Ocorrência**:
Uma vez concreta em que uma **Tarefa** acontece, num dia, para uma **Criança**, com estado próprio. Mudar a **Tarefa** afeta só as ocorrências futuras.
_Evite_: instância, execução, tarefa do dia

**Compromisso**:
Item informativo da agenda, do tipo Prova, Entrega ou **Evento**, cadastrado por um **Responsável** para a **Família** toda ou para **Crianças** escolhidas. Aparece na linha do tempo do "Meu dia" e no painel semanal, mas a **Criança** não o executa: não tem estado, não vira **Ocorrência** e não rende **Sementes**.
_Evite_: evento (para o conjunto), tarefa escolar, lembrete, atividade

**Evento**:
Tipo de **Compromisso** para um acontecimento da escola ou da **Família** (reunião, aula extra, almoço na vó), ao lado de Prova e Entrega.
_Evite_: compromisso (para o tipo), atividade, lembrete

**Habilidade**:
Área de desenvolvimento a que toda **Tarefa** pertence, numa lista fixa: Autocuidado, Organização, Estudos, Casa, Convivência e Corpo em movimento. Evolui por constância e autonomia, não por volume.
_Evite_: categoria, skill, competência

**Forma de confirmação**:
Como uma **Ocorrência** é dada por terminada: pela confirmação de um **Responsável**, pela própria **Criança** (autônoma), ou por nível, quando a criança já atingiu o **Nível de habilidade** escolhido na **Tarefa**.
_Evite_: aprovação, validação

**Pedido de ajuda**:
Aviso da **Criança** aos **Responsáveis**, ligado à **Ocorrência** e à etapa em que ela travou, que abre a **Conversa** e fica aberto até um **Responsável** marcar como resolvido. Nunca tira **Sementes** nem muda o estado da **Ocorrência**.
_Evite_: SOS, reclamação, alerta da criança

**Conversa**:
O chat de uma **Criança** com todos os **Responsáveis** da **Família**. Cada criança tem uma só, e ela é apagada junto com a criança.
_Evite_: grupo, thread, DM, sala

**Mensagem rápida**:
Texto pronto, de uma lista fixa, que a **Criança** ou o **Responsável** envia na **Conversa** com um toque. "Preciso de ajuda" é a única que abre um **Pedido de ajuda**.
_Evite_: atalho, template, figurinha

**Conquista**:
Marco automático e permanente no progresso da **Criança**. Não rende **Sementes**.
_Evite_: medalha, troféu, badge

**Nível de habilidade**:
Estágio de uma **Criança** numa **Habilidade**: Broto, Muda, Arbusto, Árvore e Floresta. Só sobe, nunca cai.
_Evite_: level, XP, rank, semente (o nível)

**Escolha**:
Conjunto de 2 ou 3 **Tarefas** que o **Responsável** oferece para um dia e período, das quais a **Criança** escolhe uma.
_Evite_: opção, sorteio, "Eu escolho" (é o nome da tela)

**Alerta**:
Aviso da **Família** a todos os **Responsáveis** sobre algo que pede ação (pedido de ajuda, confirmação, **Pedido de troca**, login pausado, mensagem, tempo esgotado). Some sozinho quando qualquer responsável age.
_Evite_: notificação, aviso, pendência

**Tarefa guiada**:
**Tarefa** com duração definida pelo **Responsável**, que a **Criança** faz no **Modo Foco**.
_Evite_: tarefa com timer, pomodoro

**Tempo mínimo**:
Opção de uma **Tarefa guiada** em que a **Ocorrência** só pode ser concluída depois que a duração inteira rodou em foco.
_Evite_: tempo obrigatório, trava

**Tempo máximo**:
Limite de duração de uma **Tarefa**, como videogame. Ao acabar, gera um aviso para a **Criança** e um **Alerta** aos **Responsáveis**, sem bloquear nem tirar **Sementes**.
_Evite_: limite de tela, bloqueio

**Modo Foco**:
Tela sem distrações de uma **Tarefa guiada** ou de uma **Sessão de foco**: relógio que esvazia, uma etapa por vez e avisos do app guardados até sair. Não rende **Sementes**.
_Evite_: pomodoro (é a técnica), modo concentração

**Sessão de foco**:
Uso livre do foco pela **Criança**, sem **Tarefa**, feito em **Blocos de foco** com pausas guiadas.
_Evite_: pomodoro, timer livre

**Bloco de foco**:
Período de foco da **Sessão de foco**, de tamanho escolhido pela **Criança** conforme a idade. Só conta se o relógio rodou inteiro.
_Evite_: pomodoro, ciclo, rodada

### Sementes e loja

**Semente**:
A moeda que a **Criança** ganha ao concluir **Ocorrências** e troca por **Recompensas**. Nunca é retirada como punição.
_Evite_: ponto, moeda, crédito, estrela

**Recompensa**:
Experiência ou item oferecido pela **Família** na loja, com custo em **Sementes**.
_Evite_: prêmio, produto, experiência

**Pedido de troca**:
Solicitação de uma **Criança** por uma **Recompensa**. Reserva as **Sementes** até um **Responsável** aprovar (débito) ou recusar (devolução).
_Evite_: compra, resgate, troca

**Ajuste de sementes**:
Crédito ou débito manual de **Sementes** feito por um **Responsável** para corrigir um engano, com motivo. Nunca é punição.
_Evite_: multa, desconto, correção

**Brinde**:
Crédito surpresa de **Sementes** que um **Responsável** dá por esforço, como **Blocos de foco** feitos. A **Criança** não sabe antes que pode ganhar.
_Evite_: bônus, prêmio, gorjeta
