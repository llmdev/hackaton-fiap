# Como publicar o Rotininha: Vercel, Neon e APK via EAS

Passo a passo do deploy de produção. Decisões em [ADR-0020](../adr/0020-deploy-ci-e-ambientes.md) (ambientes, Vercel e EAS), [ADR-0016](../adr/0016-postgres-neon-drizzle-e-isolamento-por-familia.md) (Neon), [ADR-0018](../adr/0018-uploads-no-vercel-blob-privado.md) (Blob privado) e [ADR-0028](../adr/0028-migracoes-no-build-da-vercel.md) (migrações no build).

Resumo: só existe **produção**. A Vercel publica a `main` (web e API) e roda as migrações no Neon antes de cada build. O app Android é um APK gerado pelo EAS e aponta para a URL da Vercel. Não há preview, staging nem banco por PR.

## Checklist do que só o humano pode fazer

Tudo abaixo exige conta, login ou segredo, e fica fora do repositório. Um agente não faz nenhum destes passos.

- [ ] Criar o projeto no **Neon** com PostgreSQL 17 e copiar a connection string ([passo 1](#1-banco-no-neon)).
- [ ] Criar o projeto na **Vercel** importando o repositório, com Root Directory `apps/web` ([passo 2](#2-projeto-na-vercel)).
- [ ] **Desligar os deploys de preview** na Vercel ([passo 2](#2-projeto-na-vercel)).
- [ ] Criar o store **privado** do Vercel Blob e ligá-lo ao projeto ([passo 3](#3-store-privado-do-vercel-blob)).
- [ ] Gerar o `BETTER_AUTH_SECRET` e cadastrar as variáveis de produção ([passo 4](#4-variáveis-de-ambiente)).
- [ ] Fazer o primeiro deploy e conferir o log das migrações ([passo 5](#5-primeiro-deploy-e-verificação)).
- [ ] Criar a conta no **Expo**, rodar `eas init` e commitar o `projectId` em PR próprio ([passo 6](#6-apk-android-pelo-eas)).
- [ ] Trocar o placeholder de `EXPO_PUBLIC_API_URL` no `apps/mobile/eas.json` pela URL da Vercel ([passo 6](#6-apk-android-pelo-eas)).
- [ ] Rodar `eas build --profile preview --platform android` e publicar o link do APK ([passo 6](#6-apk-android-pelo-eas)).

## O que já está no repositório

| Arquivo | Papel |
|---|---|
| `apps/web/vercel.json` | comando de build (migração + build do web) e trava que só deixa construir em produção |
| `package.json` (raiz), script `deploy:build` | `pnpm db:migrate && nx run web:build` |
| `apps/web/.env.example` | todas as variáveis, com o que vai em produção. Sem valores reais |
| `apps/mobile/eas.json`, perfil `preview` | APK Android (`buildType: apk`) com `EXPO_PUBLIC_API_URL` |

## 1. Banco no Neon

1. Em [console.neon.tech](https://console.neon.tech), crie um projeto com **Postgres 17** (a mesma versão major do `docker-compose.yml` e do CI). Região próxima da Vercel, por exemplo `AWS us-east-1` ou `São Paulo`, se houver.
2. Use o banco e a branch padrão (`main`). Não crie branches por PR: o ADR-0020 descarta banco por PR.
3. Em **Connection Details**, copie a connection string com `?sslmode=require`. Ela vira o `DATABASE_URL`. Pode ser a URL com pooler (`-pooler` no host): o app usa o driver serverless e a migração usa o `pg` pela mesma URL.

Não rode `pnpm db:seed` em produção: o seed apaga os dados antes de gravar os fictícios.

## 2. Projeto na Vercel

1. Em [vercel.com/new](https://vercel.com/new), importe `llmdev/hackaton-fiap`.
2. **Root Directory:** `apps/web`. Deixe ligado **Include files outside the root directory in the Build Step** (as libs ficam em `libs/`).
3. **Framework:** Next.js. Não preencha Build Command nem Install Command no painel: o `apps/web/vercel.json` já define o build, e a instalação roda na raiz do workspace pnpm.
4. **Node.js Version** (Settings > Build and Deployment): **24.x** (ADR-0008).
5. **Production Branch:** `main`.
6. **Desligue os previews.** Em Settings > Git, desative os deploys de outras branches e de pull requests (o nome exato da opção muda com o painel; o objetivo é que só a `main` gere deploy). Um preview usaria o banco de produção. O `ignoreCommand` do `vercel.json` já pula todo build fora de produção, mas a configuração do painel é a primeira trava.

## 3. Store privado do Vercel Blob

1. No projeto da Vercel, em **Storage**, crie um store **Blob** com acesso **Private**. O modo de acesso não muda depois (ADR-0018). Se criar público por engano, apague e crie outro.
2. Ligue o store ao projeto só no ambiente **Production**. A Vercel cria a variável `BLOB_READ_WRITE_TOKEN` sozinha.

Sem esse token, o app na Vercel recusa guardar fotos (erro "Defina BLOB_READ_WRITE_TOKEN"), porque o disco de lá é efêmero.

## 4. Variáveis de ambiente

Em Settings > Environment Variables, cadastre no ambiente **Production** (vale para o build e para o runtime). A referência comentada de cada uma está em `apps/web/.env.example`.

| Variável | Valor em produção |
|---|---|
| `DATABASE_URL` | connection string do Neon (passo 1) |
| `DATABASE_DRIVER` | `neon` |
| `BETTER_AUTH_URL` | URL pública da Vercel, com `https` e sem barra no fim (ex.: `https://<projeto>.vercel.app`) |
| `BETTER_AUTH_SECRET` | gerado com `openssl rand -base64 32`, só para produção. Nunca reaproveite o do local |
| `BLOB_READ_WRITE_TOKEN` | criado pela Vercel ao ligar o store (passo 3) |
| `ENABLE_EXPERIMENTAL_COREPACK` | `1`, para a Vercel usar o pnpm 12 do campo `packageManager` |

Não cadastre `TEST_DATABASE_URL`: ele é só dos testes locais e do CI. Os segredos ficam só no painel; o repositório tem apenas o `.env.example` (ADR-0016).

Se ainda não souber a URL final no primeiro deploy, use a URL `*.vercel.app` que a Vercel mostra ao criar o projeto e faça um redeploy depois de ajustar o `BETTER_AUTH_URL`.

## 5. Primeiro deploy e verificação

1. Dispare o deploy (Deployments > Redeploy, ou um merge na `main`).
2. No log de build, confira, nesta ordem:
   - a linha `Migrações aplicadas.` (vem do `pnpm db:migrate`);
   - o `next build` do `web` terminando sem erro.
3. Abra a URL, crie uma conta de Responsável e uma Família, e envie uma foto para conferir o Blob.

Se a migração falhar, o build para e a versão anterior continua no ar. Corrija a migração num PR; nunca edite uma migração já aplicada (ADR-0016). Toda migração precisa ser compatível com a versão anterior do app (ADR-0020).

### Como o build roda

O `vercel.json` chama `pnpm --dir ../.. deploy:build`, que faz:

1. `pnpm db:migrate`: aplica as migrações pendentes no `DATABASE_URL` com o driver `pg`, mesmo com `DATABASE_DRIVER=neon` (ADR-0028);
2. `nx run web:build`: o mesmo build do CI (`next build` em `apps/web`, depois do typecheck das libs).

Para reproduzir no local, com o Postgres do Docker (`pnpm db:up`) e o `apps/web/.env` copiado do exemplo:

```sh
DATABASE_DRIVER=pg NX_DAEMON=false pnpm deploy:build
```

## 6. APK Android pelo EAS

O iOS fica fora (exige conta paga da Apple). O APK é instalável em qualquer Android, sem loja.

1. Crie uma conta em [expo.dev](https://expo.dev) e entre no terminal: `pnpm dlx eas-cli login`.
2. Em `apps/mobile`, rode `pnpm dlx eas-cli init`. O comando grava o `extra.eas.projectId` e o `owner` no `apps/mobile/app.json`: commite essa mudança num PR próprio (`chore/eas-project-id`).
3. Em `apps/mobile/eas.json`, perfil `preview`, troque `https://SUBSTITUA-PELA-URL-DA-VERCEL.vercel.app` pela URL de produção da Vercel (a mesma do `BETTER_AUTH_URL`). Variáveis `EXPO_PUBLIC_*` entram no bundle no build: não são segredo e não podem conter segredo.
4. Gere o APK, de dentro de `apps/mobile`:

   ```sh
   pnpm dlx eas-cli build --profile preview --platform android
   ```

   O build roda na nuvem do Expo. Os scripts `eas-build-pre-install` e `eas-build-post-install` do `apps/mobile/package.json` preparam o monorepo lá.
5. Ao terminar, o EAS mostra um link e um QR code do APK. Publique o link na seção de instalação do README.

Para instalar: abra o link no Android, baixe o `.apk` e permita a instalação de fontes desconhecidas quando o sistema pedir.

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `DATABASE_URL não definida` no build | variável cadastrada só para Preview ou Development, não para Production |
| `BETTER_AUTH_SECRET não definida` no build ou no runtime | segredo ausente em Production |
| Links de convite apontando para `localhost` | `BETTER_AUTH_URL` sem a URL da Vercel |
| Build pulado com "Ignored Build Step" | deploy fora de produção: é a trava do `ignoreCommand`, funcionando |
| `pnpm` com versão errada ou erro de lockfile | falta `ENABLE_EXPERIMENTAL_COREPACK=1` |
| App mobile sem conseguir falar com a API | `EXPO_PUBLIC_API_URL` ainda com o placeholder no `eas.json` |
