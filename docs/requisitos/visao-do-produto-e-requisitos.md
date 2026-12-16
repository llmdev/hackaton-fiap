# Visão do Produto e Requisitos

> Transcrição fiel do documento original "TCC – Visão do Produto e Requisitos" (PDF), que fica fora do repositório. Esta versão em Markdown é a fonte oficial dos requisitos no projeto. As anotações da equipe que estavam entre parênteses e em caixa alta no original foram mantidas. Decisões tomadas depois deste documento ficam no `GLOSSARY.md` da raiz e nos [ADRs](../adr/README.md), não aqui.

Modelo preenchido para a reunião de definição do projeto (web gestor + app mobile + back-end), baseado nos briefings do Hackathon POSTECH 6FRNT – Parenting Tools (FIAP).

## 1. Visão do produto

**Nome do projeto:** Rotininha

**Problema que resolve:** Pais e responsáveis de crianças e adolescentes (6 a 18 anos, contexto Grupo Alun / FIAP School) enfrentam cobranças repetitivas, incerteza sobre a conclusão de atividades, rotina fragmentada (agenda escolar, mensagens, lembretes soltos) e falta de sincronia entre responsáveis. Além disso, aplicativos tradicionais focam em punição ou apenas em acúmulo de pontos, sem desenvolver autonomia, sem integrar a rotina escolar e sem acessibilidade para diferentes perfis cognitivos e sensoriais.

**Público-alvo:**

- **Web (gestor):** Pais e responsáveis que organizam a família, cadastram tarefas e eventos escolares, acompanham o painel semanal, aprovam atividades, gerenciam recompensas e configuram preferências de acessibilidade.
- **App mobile:** Crianças e adolescentes (6 a 18 anos) que acompanham o dia, executam tarefas guiadas com modo foco, fazem escolhas, pedem ajuda, veem seu progresso e trocam pontos por experiências. Também atende responsáveis para acesso inicial, consulta de alertas/pedidos de ajuda e confirmação de tarefas.

**Proposta de valor:** Centralizar a rotina familiar e escolar em uma plataforma colaborativa (web + mobile com estado compartilhado) inspirada na filosofia Montessori (motivação interna e consequências lógicas, sem punição). Em vez de planilhas ou listas genéricas, o produto conecta tarefas ao domínio de habilidades, incentiva a autonomia com escolhas guiadas e adapta a interface às necessidades de acessibilidade de cada criança.

**Objetivos do TCC:** Entregar uma solução funcional de ponta a ponta (Web + Mobile + Back-end/Persistência compartilhada) que atenda à matriz de avaliação (100 pontos), demonstrando Clean Architecture e modularização (featured sliced design), Design System consistente, acessibilidade verificável (WCAG 2.2 AA e personalização real por criança), segurança e privacidade de dados de menores (LGPD), regras documentadas e testadas (unitários, integração e E2E), pipeline CI/CD e apresentação reproduzível em vídeo de até 15 minutos.

### Dentro do escopo (MVP)

- **Área dos Responsáveis (Web completa + atalhos no Mobile):** Autenticação com e-mail e senha (LOGIN); gestão de família (CRUD FAMÍLIA – nome, sobrenome, foto, e-mail administrador, gestão de responsável); gestão de múltiplos filhos (CRUD FILHOS); convite e aceite de outros responsáveis (mesmas permissões e histórico) (ADICIONAR MAIS DE 1 RESPONSÁVEL PELO FILHO); CRUD de tarefas – adicionar a recompensa ao finalizar, sugestão: utilizar uma moeda de troca entre pai e filhos (título, ícone, categoria, etapas opcionais, recorrência, horário, nível de confirmação, pontuação e atribuição); painel semanal por filho (DASHBOARD FILHO); fila de confirmação individual e em lote com histórico (AUDITORIA); agenda escolar manual (provas, entregas e eventos integrados à linha do tempo) (AGENDA); cadastro de recompensas/experiências; área de comunicação pai e filho (CHAT); gestão da loja de trocas (CRUD DE RECOMPENSAS).
- **Área da Criança (Mobile completa):** Acesso inicial configurado pelo responsável (LOGIN PATTERN DESENHO – PIN); tela "Meu dia" (linha do tempo manhã/tarde/noite com 1 atividade em destaque por vez, ícones e imagens grandes) (DASHBOARD); tarefa guiada (etapas e temporizador visual) (INICIAR/FINALIZAR TAREFA); "Eu escolho" (ordenar atividades e/ou escolher 1 entre 3 opções) (TELA DE TAREFAS); Modo Foco (sem distrações, relógio visual e supressão de avisos do próprio app) (POMODORO); botão "Preciso de ajuda" sem penalização (CHAT); "Meu progresso" (pontos, conquistas e evolução de habilidades) (FICA NO DASHBOARD); "Loja de trocas" por experiências da família; painel de skills (MOSTRAR SKILLS MAIS EVOLUÍDAS – GAMIFICAÇÃO).
- **Engenharia, Dados e Qualidade:** Persistência compartilhada entre Web e Mobile; controle de acesso e isolamento entre famílias no back-end/BaaS; tratamento de concorrência/idempotência (sem duplicar aprovações ou trocas); testes unitários, integração e E2E; pipeline de CI/CD; documentação técnica (README + regras de tarefas e gamificação) e vídeo de até 15 min.

### Fora do escopo (fica para depois)

- Integração real com sistemas da FIAP School, calendários externos ou APIs de terceiros.
- Envio real de e-mails de convite (pode usar link ou código) e notificações push/e-mail nativas.
- Controle de notificações de outros aplicativos ou do sistema operacional durante o Modo Foco.
- Sincronização em tempo real (WebSockets) e funcionamento offline completo (cache local é opcional).
- Duplicação completa da área da criança na Web e de todas as telas administrativas dos pais no Mobile.
- Publicação em lojas oficiais (Google Play / App Store) e uso de dados reais de menores.

**Restrições:** Prazo de entrega em 29/01, equipe de 2 pessoas, tecnologias exigidas pela pós (Web em React, Angular ou Next.js; Mobile em Flutter ou React Native; Back-end/BaaS livre; Clean Architecture), repositório público no GitHub sem credenciais reais, uso exclusivo de dados fictícios e vídeo explicativo de no máximo 15 minutos.

## 2. Requisitos de negócio

Regras e objetivos do ponto de vista do negócio, sem falar de tecnologia.

- **RN01 – Motivação positiva e sem punição:** O sistema não deve aplicar penalidades (como perda de pontos) por pedidos de ajuda, atrasos ou não realização de tarefas, inspirando-se em motivação interna e consequências lógicas.
- **RN02 – Separação entre pontos e domínio de habilidades:** Pontos são utilizados para trocas por experiências na loja familiar, enquanto habilidades evoluem conforme constância e autonomia em categorias específicas de tarefas (evitando que volume de tarefas simples simule domínio de uma habilidade).
- **RN03 – Múltiplos responsáveis e auditoria:** Mais de um responsável pode gerenciar a mesma família com permissões equivalentes; ações críticas (confirmação de tarefas, revisões e aprovações de troca) devem registrar quem executou e quando.
- **RN04 – Isolamento familiar e proteção de menores:** Cada família só acessa seus próprios dados; o cadastro inicial da criança é restrito ao responsável, e crianças não podem executar ações administrativas de responsáveis.
- **RN05 – Níveis de confirmação e ciclo de vida das tarefas:** Cada tarefa define se exige confirmação de um responsável ou se pode ser concluída de forma autônoma pela criança, seguindo estados claros (incluindo recorrência, atraso, interrupção, revisão e preservação do histórico). Utilizar como base as skills de cada criança para saber se precisa ou não de confirmação sobre a tarefa realizada; isso deve ser cadastrado e gerenciado ao cadastrar uma tarefa.
- **RN06 – Consistência e ausência de duplicidade:** Ações repetidas ou simultâneas (ex.: dois responsáveis aprovando a mesma tarefa ou solicitação duplicada de troca) não podem gerar créditos ou débitos duplicados.
- **RN07 – Regras de saldo e trocas de recompensas:** Trocas só são permitidas com saldo suficiente de pontos válidos; o histórico de ganhos, gastos, resgates e correções deve permanecer sempre consistente (auditoria).
- **RN08 – Rotina escolar integrada:** Provas, entregas e eventos escolares cadastrados devem compor a mesma linha do tempo das tarefas diárias e do painel semanal. Uma única agenda pode ter diferentes tipos ou categorias de eventos cadastrados, por exemplo tarefas do lar ou atividades escolares.
- **RN09 – Personalização individual persistida:** Preferências de acessibilidade e interface são configuradas por criança e reaplicadas automaticamente em novos acessos: escolher cores (design system com mais de uma paleta disponível), tamanho de fontes, leitor de tela (acessibilidade).

## 3. Requisitos funcionais

O que o sistema faz, como histórias de usuário com prioridade (Essencial / Desejável / Bônus).

### Web (gestor)

- **RF01** – Como responsável, quero cadastrar e gerenciar múltiplos filhos para organizar rotinas individualizadas na família. *(Essencial)*
- **RF01.1** – Como responsável, quero criar e gerenciar uma família.
- **RF02** – Como responsável, quero convidar outro responsável (por link ou código) com fluxo de aceite para compartilhar a gestão com as mesmas permissões e histórico. Fica dentro da RF01.1, no CRUD de família. *(Essencial)*
- **RF03** – Como responsável, quero criar, editar, consultar e excluir tarefas (título, ícone, categoria/habilidade, etapas opcionais, recorrência, horário, nível de confirmação baseado em habilidades, pontuação, filho atribuído) para estruturar a rotina. A tarefa é um item da agenda da criança: pode ser recorrente ou não, e pode ser cadastrada na agenda da família, onde todos recebem e veem a tarefa, ou na agenda pessoal de cada criança. *(Essencial)*
- **RF04** – Como responsável, quero visualizar o painel semanal por filho (atividades concluídas, pendentes e aguardando confirmação) para ter visão rápida do andamento da semana. *(Essencial)*
- **RF04.1** – Como responsável, quero visualizar um painel/calendário da família.
- **RF05** – Como responsável, quero aprovar tarefas na fila de confirmação individualmente (1 toque) ou em lote, podendo revisar quando necessário e mantendo histórico de quem confirmou, para validar entregas com agilidade. Área de notificações. *(Essencial)*
- **RF06** – Como responsável, quero cadastrar provas, entregas e eventos na agenda escolar para integrá-los à linha do tempo da rotina. Aqui é apenas escolher o tipo/categoria do evento cadastrado nas agendas, tanto da família quanto da criança. *(Essencial)*
- **RF07** – Como responsável, quero cadastrar e gerenciar recompensas/experiências (nome e custo em pontos) e acompanhar a evolução e os resgates de cada filho para estimular autonomia. *(Essencial)*
- **RF08** – Como responsável, quero acessar uma central de alertas úteis com resumo de pendências e pedidos de ajuda para responder rapidamente às dificuldades dos filhos. Área de chat e notificações. *(Essencial)*
- **RF09** – Como responsável, quero configurar preferências de acessibilidade por criança (4 níveis de fonte, contraste padrão/alto, tema claro/escuro, fonte facilitada para dislexia, modo simples/padrão, movimento reduzido e controle de som) para adequar a experiência às necessidades de cada filho. Central de configurações de acessibilidade. *(Essencial)*

### App mobile

- **RF10** – Como responsável no mobile, quero realizar o login inicial e liberar o acesso da criança (via perfil protegido/PIN ou mecanismo equivalente) para garantir uso seguro do aplicativo. *(Essencial)*
- **RF11** – Como criança, quero visualizar a tela "Meu dia" em linha do tempo (manhã, tarde e noite), destacando uma atividade por vez com ícones e imagens grandes, para entender minha rotina sem sobrecarga. *(Essencial)*
- **RF12** – Como criança, quero executar uma tarefa guiada acompanhando suas etapas e um temporizador visual para concluir a atividade passo a passo. *(Essencial)*
- **RF13** – Como criança, quero usar a funcionalidade "Eu escolho" para ordenar atividades ou escolher 1 entre 3 opções definidas pelos responsáveis, praticando autonomia. No dashboard do "Meu dia" as tarefas vêm priorizadas e, dependendo da tarefa cadastrada, a criança pode ou não arrastar para alterar a prioridade, caso a tarefa não tenha um horário estipulado para início e fim. *(Essencial)*
- **RF14** – Como criança, quero ativar o Modo Foco (Pomodoro) (tela sem distrações, relógio visual e supressão de avisos do próprio app) para manter a concentração durante a atividade. *(Essencial)*
- **RF15** – Como criança, quero acionar o botão "Preciso de ajuda", abrindo um chat durante uma atividade, para notificar o responsável sem sofrer punição. *(Essencial)*
- **RF16** – Como criança, quero consultar "Meu progresso" (pontos, conquistas e evolução de habilidades) para acompanhar meu desenvolvimento. *(Essencial)*
- **RF17** – Como criança, quero acessar a "Loja de trocas" para solicitar ou realizar trocas de pontos por experiências cadastradas pela família. *(Essencial)*
- **RF18** – Como responsável no mobile, quero consultar alertas/pedidos de ajuda e confirmar tarefas pendentes para acompanhar a rotina mesmo fora do computador. *(Essencial)*

### Back-end / comuns

- **RF20** – Autenticação de responsáveis (e-mail e senha) e controle de acesso por perfil (responsável vs. criança) aplicado no back-end/BaaS, com isolamento de dados entre famílias. *(Essencial)*
- **RF21** – Persistência compartilhada entre Web e Mobile cobrindo famílias, responsáveis, crianças, tarefas, ocorrências recorrentes, eventos escolares, preferências, alertas, progresso, conquistas e trocas. *(Essencial)*
- **RF22** – Motor de regras de tarefas e gamificação (estados, níveis de confirmação, recorrência, exceções de atraso/interrupção/revisão, crédito de pontos, evolução de habilidades e validação de saldo). *(Essencial)*
- **RF23** – Controle de idempotência e concorrência para impedir duplicidade em confirmações simultâneas, ações repetidas e solicitações de troca, preservando histórico auditável. *(Essencial)*

## 4. Requisitos não funcionais

Como o sistema deve se comportar.

- **RNF01 – Desempenho:** Interface responsiva e fluida com estados claros de carregamento, erro e sucesso em todas as ações; alterações feitas em uma plataforma devem refletir na outra ao atualizar a tela ou sincronizar, sem perda de dados ao fechar e reabrir o app.
- **RNF02 – Segurança (autenticação, senhas, dados sensíveis):** Autenticação com e-mail e senha; autorização e isolamento entre famílias garantidos no servidor/regras de acesso do BaaS; minimização de dados de menores alinhada aos princípios da LGPD; uso exclusivo de dados fictícios e ausência de senhas, chaves privadas ou `.env` reais no repositório (usar `.env.example`).
- **RNF03 – Usabilidade e acessibilidade:** Referência WCAG 2.2 nível AA na Web e equivalentes no Mobile. Navegação por teclado com foco visível e ordem lógica na Web; suporte a leitores de tela (mínimo 1 fluxo mobile e verificação semântica web); áreas clicáveis e de toque ampliadas; feedback acessível sem depender apenas de cor; personalização persistida por criança (até 4 níveis de tamanho de fonte respeitando a escala do sistema, contraste padrão/alto, tema claro/escuro, fonte para dislexia, modo simples com 1 ação por tela, movimento reduzido e controle de som).
- **RNF04 – Disponibilidade e deploy (CI/CD):** Pipeline versionado no repositório (ex.: GitHub Actions) acionado em push/PR com verificação de qualidade, build web e testes automatizados (sinalizando falhas). CD automatizando publicação web (ou geração de artefato de versão) e distribuição/build reproduzível do mobile (APK, Expo ou instruções claras).
- **RNF05 – Manutenibilidade (arquitetura, testes, padrão de código):** Clean Architecture (domínio isolado, casos de uso independentes de UI, adaptadores e interfaces bem definidos); modularização clara (painel, tarefas, perfil, configurações); Design System compartilhado/coerente (tokens de cor, tipografia, espaçamento, temas e estados de interação); testes unitários (regras de tarefas e gamificação), testes de integração (persistência, permissões, isolamento e idempotência) e teste E2E automatizado de ao menos um fluxo principal.
- **RNF06 – Compatibilidade (navegadores, Android/iOS):** Aplicação Web responsiva compatível com navegadores modernos em diferentes tamanhos de tela; aplicação Mobile em Flutter ou React Native executável em Android ou iOS (dispositivo físico ou emulador), preservando coerência visual, cognitiva e de regras de negócio com a Web.

## 5. Decisões da reunião

- **Data:** [a preencher na reunião]
- **Decidido:** escopo base do MVP, requisitos de negócio, funcionais e não funcionais consolidados a partir dos briefings do Hackathon POSTECH 6FRNT (Parenting Tools).
- **Pendências e responsáveis:**
  - Definir nome do projeto e identidade visual.
  - Escolher stack técnica (Web: React, Next.js ou Angular; Mobile: Flutter ou React Native; Back-end/BaaS: próprio, Firebase ou Supabase).
  - Definir regras detalhadas de produto exigidas nos Cenários A–E (acesso da criança via PIN/perfil, modalidade do "Eu escolho", máquina de estados/exceções de tarefas, modelo de evolução de habilidades e se trocas exigem aprovação).
  - Dividir tarefas entre os 2 integrantes e fechar cronograma até a entrega em 29/01.

## 6. Arquitetura

*(Seção vazia no documento original. A arquitetura está em [`docs/ARQUITETURA.md`](../ARQUITETURA.md).)*
