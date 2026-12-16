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

**Evento**:
Compromisso informativo na linha do tempo (prova, entrega, evento escolar ou da **Família**) que a **Criança** não executa e que não rende **Sementes**.
_Evite_: atividade, tarefa escolar, lembrete

**Habilidade**:
Área de desenvolvimento a que toda **Tarefa** pertence, numa lista fixa: Autocuidado, Organização, Estudos, Casa, Convivência e Corpo em movimento. Evolui por constância e autonomia, não por volume.
_Evite_: categoria, skill, competência

**Forma de confirmação**:
Como uma **Ocorrência** é dada por terminada: pela confirmação de um **Responsável**, pela própria **Criança** (autônoma), ou por nível, quando a criança já atingiu o **Nível de habilidade** escolhido na **Tarefa**.
_Evite_: aprovação, validação

**Escolha**:
Conjunto de 2 ou 3 **Tarefas** oferecido para um dia e período, do qual a **Criança** escolhe uma.
_Evite_: opção, sorteio

**Pedido de ajuda**:
Aviso da **Criança** aos **Responsáveis** durante uma **Ocorrência**. Nunca tira **Sementes**.
_Evite_: SOS, reclamação, alerta da criança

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
Aviso da **Família** a todos os **Responsáveis** sobre algo que pede ação (pedido de ajuda, confirmação, **Pedido de troca**, login pausado, mensagem). Some sozinho quando qualquer responsável age.
_Evite_: notificação, aviso, pendência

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
