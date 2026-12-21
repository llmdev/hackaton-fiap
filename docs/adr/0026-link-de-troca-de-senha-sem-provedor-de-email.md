# ADR-0026: Link de troca de senha atrás de uma porta, sem provedor de e-mail no MVP

- **Status:** Proposta
- **Data:** 2026-12-21
- **Decisores:** agente (issue #14), aguardando revisão humana

## Contexto

A #14 pede a tela "recuperar senha" do protótipo WebLogin ("Mandamos um link para o seu e-mail. Ele vale por 1 hora."). O Better Auth gera o link e chama um `sendResetPassword` que o app precisa implementar, mas nenhum ADR escolheu um provedor de e-mail. A spec 002 deixa envio de e-mail de convite e notificações push fora do escopo, e o MVP não tem conta em serviço de e-mail. Escolher um provedor é decisão de arquitetura e de custo, que não cabe ao agente tomar sozinho.

## Decisão

1. A entrega do link passa por uma porta do web, `PasswordResetMailer` (`apps/web/src/server/infrastructure/auth/password-reset-mailer.ts`). O Better Auth chama a porta; nada fora dela sabe como o link chega à pessoa.
2. Até haver provedor, a implementação é `logPasswordResetMailer`: o link sai no log do servidor (`[rotininha] Link de troca de senha para …`), e quem cuida do ambiente repassa à pessoa.
3. O fluxo já é o definitivo: link de uso único, válido por 1 hora, que encerra as sessões abertas ao trocar a senha, e resposta igual exista a conta ou não.
4. Quando o time escolher um provedor, um novo ADR o registra, e só a implementação da porta muda.

## Alternativas consideradas

- **Escolher já um provedor (Resend, SES etc.):** exige conta, domínio verificado e custo, e seria decisão em silêncio.
- **Tirar a recuperação de senha do MVP:** contraria a #14 e o protótipo.
- **Mostrar o link na própria tela:** qualquer pessoa trocaria a senha de qualquer e-mail.

## Consequências

- A tela e o fluxo ficam prontos e testados. Em produção, a recuperação depende de alguém ler o log até o provedor existir.
- Trocar o provedor é mudar um arquivo.
- Sensors: o teste de integração `apps/web/src/server/account/guardian-accounts.integration.spec.ts` usa uma porta falsa e prova o fluxo (link enviado, senha trocada, link sem segundo uso, e-mail sem conta sem envio).
- "Provedor de e-mail" entra em "Decisões em aberto" no `docs/ARQUITETURA.md`.
