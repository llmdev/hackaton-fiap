# Feature 002: Família, acesso e alertas

- **Status:** Em andamento
- **Plataformas:** web, mobile
- **ADRs relacionados:** [0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md), [0017](../adr/0017-autenticacao-com-better-auth-e-acesso-da-crianca.md), [0018](../adr/0018-uploads-no-vercel-blob-privado.md), [0022](../adr/0022-preferencias-de-acessibilidade-persistidas-por-crianca.md)

## Problema

Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pedem família com vários responsáveis (RF01, RF01.1, RF02, RN03), proteção de menores (RN04, RNF02), central de alertas (RF08, RF18) e preferências de acessibilidade por criança (RF09, RN09). Esta spec fixa as regras que todas as telas desses fluxos seguem. Os termos estão no [GLOSSARY.md](../../GLOSSARY.md).

## Comportamento esperado

### Família e responsáveis

- A **Família** tem nome e foto opcional. Quem a cria é só o primeiro **Responsável**, sem poderes extras: não existe administrador.
- Cada Responsável pertence a uma única Família no MVP. A Família sempre tem ao menos 1 Responsável.
- **Convite:**
  - código de 6 caracteres e link, válido por 7 dias e de uso único;
  - o convidado cria a própria conta (e-mail e senha) e entra com as mesmas permissões, vendo todo o histórico;
  - não há envio de e-mail: o Responsável copia o código ou o link e compartilha.
- Qualquer Responsável remove outro, menos o último. A remoção fica no histórico, e as ações passadas mantêm o nome de quem as fez.

### Criança

- Cadastro mínimo: apelido, ano de nascimento, avatar ou foto, **Padrão de desenho** e **Preferências de acessibilidade**. Nada de nome completo, documento ou escola.
- Só Responsáveis cadastram, editam e excluem Crianças.
- Excluir uma Criança, depois de confirmação explícita, apaga de forma definitiva os dados, o histórico e as fotos dela.

### Acesso no mobile

Regras de autenticação no [ADR-0017](../adr/0017-autenticacao-com-better-auth-e-acesso-da-crianca.md). A área do Responsável no app tem só:
- vincular o aparelho;
- cadastrar e redefinir o Padrão de desenho de cada Criança;
- central de Alertas;
- fila de confirmação, com confirmar e pedir revisão;
- aprovar ou recusar Pedidos de troca;
- chat.

O CRUD de Tarefas, Família, Recompensas e Preferências fica só no web.

Conta do Responsável no mobile: só entrar, com e-mail e senha. Criar conta, aceitar Convite e recuperar senha ficam só no web, e a tela de login do app avisa isso e leva o Responsável até o web.

### Alertas

- **Tipos:** pedido de ajuda, Ocorrência aguardando confirmação, Pedido de troca, login por padrão pausado, nova mensagem e tempo esgotado (Tarefa com tempo máximo, ver [spec 001](001-regras-de-tarefas-e-gamificacao.md)).
- Os Alertas são da Família, e todos os Responsáveis veem os mesmos.
- Um Alerta se resolve sozinho quando qualquer Responsável faz a ação correspondente.
- A contagem aparece como selo no menu, no web e no mobile. Sem notificação push.

### Preferências de acessibilidade

- **Itens:** tamanho da fonte (4 níveis, somados à escala do sistema), contraste padrão ou alto, tema claro ou escuro, paleta (os temas do design system), fonte para dislexia, modo simples (uma ação por tela), movimento reduzido, som ligado ou desligado, e "Entrar sem desenho".
- O Responsável altera todas. A Criança pode trocar só a paleta e o som no próprio app.
- As preferências dos Responsáveis no web ficam só no navegador, seguindo o sistema.

### Tempo

- O fuso de referência é **America/Sao_Paulo**, fixo para todas as famílias.

## Critérios de aceitação

- [x] **CA-002-01** **Dado** um Responsável sem família, **quando** cria uma Família, **então** ele é o único Responsável dela e não recebe nenhuma permissão a mais que os futuros.
- [x] **CA-002-02** **Dado** um Convite usado uma vez, **quando** alguém tenta usá-lo de novo, **então** o uso é recusado.
- [x] **CA-002-03** **Dado** um Convite criado há 8 dias, **quando** alguém tenta usá-lo, **então** o uso é recusado por expiração.
- [x] **CA-002-04** **Dado** um Responsável que aceitou um Convite, **quando** consulta o histórico, **então** vê as ações feitas antes da entrada dele.
- [x] **CA-002-05** **Dado** uma Família com 1 Responsável, **quando** ele tenta se remover, **então** a remoção é recusada.
- [x] **CA-002-06** **Dado** um Responsável removido, **quando** o histórico é consultado, **então** as ações dele continuam com o nome dele.
- [x] **CA-002-07** **Dado** uma sessão de Criança, **quando** ela tenta cadastrar, editar ou excluir qualquer Criança, Tarefa ou Recompensa, **então** a ação é recusada.
- [ ] **CA-002-08** **Dado** um Responsável da Família A, **quando** tenta ler ou alterar dados da Família B, **então** a ação é recusada.
- [ ] **CA-002-09** **Dado** a exclusão confirmada de uma Criança, **quando** concluída, **então** não resta nenhum dado, histórico ou foto dela.
- [ ] **CA-002-10** **Dado** uma Ocorrência aguardando confirmação com um Alerta, **quando** qualquer Responsável a confirma, **então** o Alerta some para todos.
- [ ] **CA-002-11** **Dado** preferências salvas para uma Criança, **quando** ela entra em outro Aparelho vinculado, **então** as mesmas preferências são aplicadas.
- [ ] **CA-002-12** **Dado** uma sessão de Criança, **quando** ela tenta mudar o tamanho da fonte, **então** a ação é recusada; **quando** muda a paleta ou o som, **então** a mudança é salva.
- [x] **CA-002-13** **Dado** 23h50 em São Paulo, **quando** o dia é avaliado, **então** vale a data de São Paulo, qualquer que seja o fuso do aparelho.
- [ ] **CA-002-14** **Dado** o app mobile, **quando** um Responsável sem conta ou que esqueceu a senha abre a tela de login, **então** não há cadastro nem recuperação de senha no app, e a tela indica que isso é feito no web.

## Fora do escopo

- Envio de e-mail de convite e notificações push.
- Responsável em mais de uma Família.
- Fuso horário por família.
- Telas: cada fluxo terá a própria spec de interface.

## Impacto técnico

| Camada | Mudança |
|---|---|
| `libs/core/src/domain` (entidades, regras) | Família, Responsável, Criança, Convite, Alerta, Preferências de acessibilidade e regras de permissão por papel |
| `libs/core/src/application` (casos de uso, portas) | Criar família, convidar, aceitar convite, remover responsável, CRUD de criança, gerar e resolver alertas, salvar preferências; portas de repositório, relógio e arquivos |
| `libs/contracts` | Schemas de família, convite, criança, alerta e preferências |
| Adaptadores (`apps/web/src/server`) | Repositórios Drizzle, adaptador do Better Auth para `Actor`, Vercel Blob |
| API (`apps/web/src/app/api`) | Rotas usadas pelo mobile: alertas, confirmação, trocas, padrão, preferências |
| UI web (`libs/ui-web` + telas em `apps/web`) | Nas specs de interface |
| UI mobile (`libs/ui-mobile` + telas em `apps/mobile`) | Nas specs de interface |

## Perguntas em aberto

- Nenhuma.
