# Rotininha

Monorepo Nx do Rotininha: web e API em Next.js (`apps/web`), app Android em Expo (`apps/mobile`) e o núcleo de negócio em `libs/core`. A documentação fica em [`docs/`](docs/README.md); agentes começam pelo [AGENTS.md](AGENTS.md).

## Rodando localmente

Requisitos: Node 24, pnpm 12 e Docker.

```sh
pnpm install
cp apps/web/.env.example apps/web/.env
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm web      # web e API em http://localhost:3000
pnpm mobile   # Expo em http://localhost:8081 (abra no Expo Go)
```

Os demais comandos e os sensores estão no [AGENTS.md](AGENTS.md#5-rodando-localmente).

## Deploy e instalação do app

- **Web e API:** Vercel, só a `main`, com banco no Neon e migrações no build ([ADR-0020](docs/adr/0020-deploy-ci-e-ambientes.md), [ADR-0028](docs/adr/0028-migracoes-no-build-da-vercel.md)).
- **Android:** APK gerado pelo EAS (perfil `preview`).

O passo a passo, com a checklist do que depende de contas externas, está no [guia de deploy](docs/guias/deploy.md).

**Instalar o APK:** o link do build mais recente entra aqui depois do primeiro `eas build`. Abra o link no Android, baixe o `.apk` e permita a instalação de fontes desconhecidas quando o sistema pedir.
