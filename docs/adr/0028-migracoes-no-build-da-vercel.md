# ADR-0028: Migrações no build da Vercel, com o driver pg e só em produção

- **Status:** Proposta
- **Data:** 2026-12-28
- **Decisores:** agente (preparação da issue #30), aguardando revisão humana

> Detalha o "como" de duas frases do [ADR-0020](0020-deploy-ci-e-ambientes.md): "Migrações rodam direto em produção no deploy da `main`" e "Deploys de preview desativados". O resto do ADR-0020 continua valendo.

## Contexto

O ADR-0020 diz que as migrações rodam no deploy da `main`, mas não diz em que passo nem com qual driver. O [ADR-0016](0016-postgres-neon-drizzle-e-isolamento-por-familia.md) usa o driver serverless do Neon (`DATABASE_DRIVER=neon`) no app em produção e o `pg` no local e no CI. O `pnpm db:migrate` (`apps/web/src/server/infrastructure/db/scripts/migrate.ts`) já aplica as migrações com o `pg`. O web fica em `apps/web` num monorepo Nx com pnpm 12, e a Vercel precisa saber como instalar e construir esse projeto.

## Decisão

1. **Configuração versionada em `apps/web/vercel.json`.** O projeto da Vercel usa `apps/web` como *Root Directory*, com "Include files outside the root directory" ligado (as libs ficam em `libs/`).
2. **Migração antes do build, no mesmo comando.** O `buildCommand` é `pnpm --dir ../.. deploy:build`, e o script `deploy:build` da raiz roda `pnpm db:migrate && nx run web:build`. Se a migração falhar, o build falha e a versão anterior continua no ar.
3. **Migrações sempre com o driver `pg`.** O Neon aceita o protocolo padrão do Postgres por TCP com TLS, e a migração é um processo único no build, sem as limitações do serverless. Assim a migração usa o mesmo código provado no local e nos testes de integração. O `DATABASE_DRIVER=neon` continua valendo só para o app.
4. **Só produção constrói.** O `ignoreCommand` do `vercel.json` pula todo build com `VERCEL_ENV` diferente de `production`. É uma segunda trava, além de desligar os previews no painel: um preview migraria o banco de produção.
5. **pnpm pelo Corepack.** A variável `ENABLE_EXPERIMENTAL_COREPACK=1` na Vercel faz o build usar o pnpm do campo `packageManager`.

## Alternativas consideradas

- **Migrar num job do GitHub Actions depois do merge:** exigiria a URL do banco de produção também como segredo do GitHub, e o deploy da Vercel poderia publicar antes da migração terminar.
- **Migrar com o driver serverless do Neon (`drizzle-orm/neon-serverless/migrator`):** funciona, mas seria um caminho de código que só roda em produção e que nenhum teste local exercita.
- **Migrar na inicialização do app:** cada função serverless tentaria migrar, com corrida entre instâncias e atraso na primeira requisição.

## Consequências

- Um deploy com migração quebrada não sobe; o erro aparece no log de build da Vercel.
- Toda migração precisa ser compatível com a versão anterior do app, que segue no ar até o build terminar (já previsto no ADR-0020).
- O `DATABASE_URL` precisa estar disponível no build (variável de "Production" na Vercel, que vale para build e runtime).
- Guide: [guia de deploy](../guias/deploy.md). Sensor: o passo "Migrações em dia com o schema do Drizzle" do CI e o próprio build da Vercel, que falha se a migração falhar.
