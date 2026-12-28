# ADR-0028: Sessão da Criança no Better Auth, Aparelho vinculado e Padrão de desenho guardados só em hash

- **Status:** Proposta
- **Data:** 2026-12-28
- **Decisores:** agente (issue #17), aguardando revisão humana

> Numeração: o número é o próximo livre na `main` na hora do merge (o sensor `adr-sequencia` não aceita buracos). Se outro ADR entrar antes, este é renumerado no rebase, junto com a migração `0003_child_access`.

## Contexto

O [ADR-0017](0017-autenticacao-com-better-auth-e-acesso-da-crianca.md) decidiu que a Criança entra por um Aparelho vinculado com o Padrão de desenho, numa sessão do Better Auth, e deixou em aberto como guardar isso. A issue #17 precisava:
- de um usuário do Better Auth para a Criança, mas `users.email` é `NOT NULL UNIQUE` e a Criança não tem e-mail;
- de onde guardar o vínculo do aparelho, o hash do padrão, a pausa por erros e "Entrar sem desenho";
- de um destino para o alerta "login por padrão pausado", que ainda não tem central de Alertas (#26).

## Decisão

1. **Usuário da Criança:** linha em `users` com `id` igual ao da Criança, nome neutro (`Criança`) e e-mail sintético `<id>@crianca.rotininha.invalid` (domínio reservado da RFC 2606, que nunca recebe mensagem). Sem linha em `accounts`, então não há senha. É criada na primeira entrada; o apelido fica só em `children`.
2. **Exclusão:** `DrizzleChildRepository.delete` apaga a Criança e o usuário dela na mesma transação; as sessões saem em cascata (CA-002-09).
3. **Tabelas novas** (bloco "Acesso da criança" do schema):
   - `linked_devices`: `family_id`, `token_hash` (SHA-256, único), `linked_by`, `linked_at`, `revoked_at`;
   - `child_credentials`: uma linha por Criança, com `pattern_hash` (scrypt com salt, o mesmo `hashPassword` do Better Auth), `failed_attempts`, `locked_until` e `sign_in_without_pattern`.
4. **Segredos só em hash:** o token do aparelho (256 bits aleatórios) existe só no SecureStore do aparelho; o padrão nunca é guardado. Os casos de uso recebem o token pela porta `DeviceRepository`, e o adaptador é quem calcula o hash.
5. **Contador de erros atômico:** `update … set failed_attempts = failed_attempts + 1 returning`; o core decide a pausa a partir do total (`lockAfterFailure`). O alerta sai uma vez, no erro que completa 5.
6. **Plugin próprio do Better Auth** (`child-sign-in-plugin.ts`): `/sign-in/pattern` (token do aparelho no cabeçalho `x-rotininha-device`) e `/sign-in/child` ("Entrar sem desenho", exige a sessão do Responsável, que é apagada: o aparelho fica só com a sessão da Criança). Os casos de uso chegam ao plugin por closure, montados em `composition.ts`.
7. **A sessão da Criança só vale com o aparelho:** `findSessionActor` só converte a sessão da Criança em `Actor` quando o pedido traz o token de um aparelho vinculado da Família dela. Desvincular o aparelho encerra o acesso por ele, e a sessão da Criança nunca abre a área do Responsável nem as telas de conta do web.
8. **Alerta por porta:** `PatternLockAlerts`, com adaptador que escreve no log (só ids e horário, sem apelido) até a central de Alertas (#26).
9. **"Entrar sem desenho"** fica em `child_credentials`. Quando as Preferências de acessibilidade chegarem (#27), a coluna pode migrar para elas.
10. **Mobile:** `@better-auth/expo` no servidor e no app (cookie no SecureStore), `trustedOrigins` com `rotininha://` (o plugin do Expo acrescenta `exp://` em desenvolvimento).

## Alternativas consideradas

- **Tornar `users.email` opcional:** mexe no modelo que o Better Auth espera e no índice único; o e-mail `.invalid` resolve sem alterar o schema do Better Auth.
- **Criar o usuário pelo `internalAdapter.createUser` com id forçado:** o adaptador só aceita id forçado em alguns formatos (UUID); um `insert … on conflict do nothing` no próprio adaptador Drizzle é previsível.
- **Hash do token do aparelho com scrypt:** desnecessário para 256 bits aleatórios e impediria a busca direta pelo hash.
- **Colunas do padrão em `children`:** misturaria segredo de autenticação com o cadastro, que é lido em muitas telas.

## Consequências

- Uma Criança tem no máximo um usuário, e excluí-la apaga usuário, sessões e credencial.
- A API do mobile manda dois cabeçalhos: o cookie da sessão e `x-rotininha-device`.
- Sensores: testes unitários do core (padrão, pausa, casos de uso com CA-002-07 e CA-002-08) e o teste de integração `apps/web/src/server/child-sign-in.integration.spec.ts` (aparelho não vinculado, só hashes no banco, pausa com relógio manual, outra Família, exclusão).
- A central de Alertas (#26) troca o adaptador de log por um que grava o Alerta.
