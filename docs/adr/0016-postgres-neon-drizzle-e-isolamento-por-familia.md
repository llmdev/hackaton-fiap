# ADR-0016: Postgres no Neon com Drizzle e isolamento por família na aplicação

- **Status:** Aceita
- **Data:** 2026-12-14
- **Decisores:** time (decidiu no grilling e aceitou em 2026-12-14), redigido por agente

## Contexto

O banco e o ORM estavam em "Decisões em aberto". Os [requisitos](../requisitos/visao-do-produto-e-requisitos.md) pedem persistência compartilhada entre web e mobile (RF21), saldo de pontos com histórico auditável (RN07), ausência de duplicidade em ações simultâneas (RN06, RF23) e isolamento entre famílias garantido no servidor (RN04, RNF02). O documento deixava em aberto um BaaS (Firebase, Supabase) ou um back-end próprio. Mas o [ADR-0003](0003-web-e-backend-nextjs.md) e o [ADR-0012](0012-clean-architecture-com-nucleo-em-libs-core.md) já fazem da API Next.js o único back-end.

## Decisão

1. **Banco:** PostgreSQL hospedado no **Neon** em produção. Em desenvolvimento, Postgres local via Docker (`docker compose`). Não há outros ambientes ([ADR-0020](0020-deploy-ci-e-ambientes.md)).
2. **ORM:** **Drizzle**, com o driver serverless do Neon em produção e o driver `pg` no local e no CI. Migrações geradas pelo `drizzle-kit` e versionadas no repositório.
3. **Infraestrutura atrás da API:** nenhum app acessa o banco nem um SDK de BaaS diretamente. O schema Drizzle e os repositórios ficam em `apps/web/src/server/infrastructure`, implementando portas declaradas em `libs/core/src/application`. O `core` nunca importa Drizzle.
4. **Isolamento lógico por família:**
   - todo caso de uso recebe um `Actor` (papel `responsavel` ou `crianca`, `id` e `familyId`) e verifica a permissão no `core`;
   - todo repositório filtra por `familyId`;
   - não usamos Row Level Security nem outro recurso de isolamento do banco.
5. **Consistência:** créditos, débitos e confirmações rodam em transação, com chave de idempotência, para cumprir o RN06 e o RF23.
6. **Dados fictícios:** o banco é populado por um script de seed com dados inventados. Nenhuma credencial real vai para o repositório: só `.env.example`.

## Alternativas consideradas

- **Firebase ou Supabase com SDK direto nos apps e regras de acesso no BaaS:** espalharia regra de negócio fora do `core` e contrariaria o ADR-0012.
- **Supabase só como Postgres:** viável, mas o time preferiu o Neon. Os arquivos ficam no Vercel Blob ([ADR-0018](0018-uploads-no-vercel-blob-privado.md)).
- **Prisma:** mais conhecido, mas com engine mais pesada no serverless. O Drizzle tem adaptador oficial do Better Auth e fica mais próximo do SQL.
- **Row Level Security no Postgres:** dá isolamento no banco, mas duplica a regra de permissão que já está nos casos de uso e complica os testes.

## Consequências

- Regras de permissão e isolamento ficam testáveis no `core`, sem banco, com repositórios em memória.
- Esquecer o filtro por `familyId` num repositório vaza dados entre famílias. Isso exige teste de integração por repositório.
- Sensors: testes de integração contra Postgres real (local e CI) provando isolamento, permissões e idempotência (RNF05). A lint de fronteiras já impede que o `core` importe Drizzle.
- Esta decisão fecha "Banco de dados e ORM" em `docs/ARQUITETURA.md`.
