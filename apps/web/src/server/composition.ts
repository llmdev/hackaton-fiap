// Raiz de composição (ADR-0012): monta os casos de uso do core com os adaptadores reais.
// Route Handlers e Server Actions usam só o que sai daqui; nunca o banco ou um repositório direto.
import {
  acceptInviteUseCase,
  createFamilyUseCase,
  createInviteUseCase,
  listFamilyHistoryUseCase,
  removeGuardianUseCase,
  type AcceptInviteCommand,
  type Actor,
  type Clock,
  type CreateFamilyCommand,
  type IdGenerator,
  type InviteCodeGenerator,
} from '@rotininha/core';
import { DrizzleChildDirectory } from './infrastructure/child/drizzle-child-directory.ts';
import { connectDatabase, databaseConfigFromEnv, type Database } from './infrastructure/db/client.ts';
import { DrizzleFamilyHistoryRepository } from './infrastructure/family/drizzle-family-history-repository.ts';
import { DrizzleFamilyRepository } from './infrastructure/family/drizzle-family-repository.ts';
import { DrizzleInviteRepository } from './infrastructure/family/drizzle-invite-repository.ts';
import { randomIds, randomInviteCodes, systemClock } from './infrastructure/system/system-ports.ts';

/** Portas que não dependem do banco; os testes trocam por versões determinísticas. */
export interface SystemPorts {
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly codes: InviteCodeGenerator;
}

export function createServer(db: Database, system: Partial<SystemPorts> = {}) {
  const ports = {
    families: new DrizzleFamilyRepository(db),
    invites: new DrizzleInviteRepository(db),
    history: new DrizzleFamilyHistoryRepository(db),
    children: new DrizzleChildDirectory(db),
    clock: system.clock ?? systemClock,
    ids: system.ids ?? randomIds,
    codes: system.codes ?? randomInviteCodes,
  };

  return {
    family: {
      create: (command: CreateFamilyCommand) => createFamilyUseCase(ports, command),
      createInvite: (actor: Actor) => createInviteUseCase(ports, actor),
      acceptInvite: (command: AcceptInviteCommand) => acceptInviteUseCase(ports, command),
      removeGuardian: (actor: Actor, guardianId: string) => removeGuardianUseCase(ports, actor, guardianId),
      listHistory: (actor: Actor) => listFamilyHistoryUseCase(ports, actor),
    },
  };
}

export type Server = ReturnType<typeof createServer>;

let server: Server | undefined;

/** Servidor da aplicação, com o banco do ambiente (DATABASE_URL). Uma conexão por processo. */
export function getServer(): Server {
  server ??= createServer(connectDatabase(databaseConfigFromEnv()).db);
  return server;
}
