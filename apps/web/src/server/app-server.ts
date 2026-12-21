// Servidor da aplicação dentro do Next.js: o mesmo createServer, com o banco do ambiente e o plugin
// que deixa as Server Actions gravarem o cookie de sessão. Fica fora de composition.ts para o seed e os
// testes de integração montarem o servidor sem carregar o Next.
import { nextCookies } from 'better-auth/next-js';
import { createServer, type Server } from './composition.ts';
import { connectDatabase, databaseConfigFromEnv } from './infrastructure/db/client.ts';

let server: Server | undefined;

/** Uma conexão por processo (DATABASE_URL). */
export function getServer(): Server {
  server ??= createServer(connectDatabase(databaseConfigFromEnv()).db, {}, { plugins: [nextCookies()] });
  return server;
}
