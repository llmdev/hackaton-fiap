// Ambiente dos E2E: porta e banco próprios, para nunca encostar no servidor de desenvolvimento
// (3000 e 8081) nem no banco do dia a dia ou no dos testes de integração.

/** Porta do `next start` dos E2E. Muda com E2E_PORT. */
export function e2ePort(): number {
  return Number(process.env['E2E_PORT'] ?? 3100);
}

/**
 * Banco dos E2E (E2E_DATABASE_URL). O globalSetup apaga os dados dele e grava o seed a cada execução, por isso
 * o nome do banco precisa terminar em `_e2e`: assim nenhum banco de desenvolvimento ou de produção é apagado por engano.
 */
export function e2eDatabaseUrl(): string {
  const url = process.env['E2E_DATABASE_URL'] ?? 'postgres://rotininha:rotininha@localhost:5433/rotininha_test_e2e';
  const database = new URL(url).pathname.slice(1);
  if (!database.endsWith('_e2e')) {
    throw new Error(
      `E2E_DATABASE_URL aponta para o banco "${database}". Os E2E apagam os dados do banco: use um banco só deles, com nome terminado em "_e2e" (ex.: rotininha_test_e2e).`,
    );
  }
  return url;
}
