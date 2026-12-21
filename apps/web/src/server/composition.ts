// Raiz de composição (ADR-0012): monta os casos de uso do core com os adaptadores reais.
// Route Handlers e Server Actions usam só o que sai daqui; nunca o banco ou um repositório direto.
import {
  acceptInviteUseCase,
  createFamilyUseCase,
  createInviteUseCase,
  listFamilyHistoryUseCase,
  previewInviteUseCase,
  removeGuardianUseCase,
  type AcceptInviteCommand,
  type Actor,
  type Clock,
  type CreateFamilyCommand,
  type IdGenerator,
  type InviteCodeGenerator,
} from '@rotininha/core';
import { createGuardianAccounts } from './account/guardian-accounts.ts';
import { authEnvFromProcess, createAuth, type AuthConfig } from './infrastructure/auth/create-auth.ts';
import { logPasswordResetMailer } from './infrastructure/auth/password-reset-mailer.ts';
import { DrizzleChildDirectory } from './infrastructure/child/drizzle-child-directory.ts';
import type { Database } from './infrastructure/db/client.ts';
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

export function createServer(db: Database, system: Partial<SystemPorts> = {}, authConfig: Partial<AuthConfig> = {}) {
  const ports = {
    families: new DrizzleFamilyRepository(db),
    invites: new DrizzleInviteRepository(db),
    history: new DrizzleFamilyHistoryRepository(db),
    children: new DrizzleChildDirectory(db),
    clock: system.clock ?? systemClock,
    ids: system.ids ?? randomIds,
    codes: system.codes ?? randomInviteCodes,
  };
  const config: AuthConfig = { ...authEnvFromProcess(), mailer: logPasswordResetMailer, ...authConfig };
  const auth = createAuth(db, config);

  return {
    /** Better Auth: só o Route Handler de /api/auth usa direto. */
    auth,
    /** Endereço público do web, base dos links de Convite. */
    baseURL: config.baseURL,
    accounts: createGuardianAccounts(auth, ports),
    family: {
      create: (command: CreateFamilyCommand) => createFamilyUseCase(ports, command),
      createInvite: (actor: Actor) => createInviteUseCase(ports, actor),
      previewInvite: (code: string) => previewInviteUseCase(ports, code),
      acceptInvite: (command: AcceptInviteCommand) => acceptInviteUseCase(ports, command),
      removeGuardian: (actor: Actor, guardianId: string) => removeGuardianUseCase(ports, actor, guardianId),
      listHistory: (actor: Actor) => listFamilyHistoryUseCase(ports, actor),
    },
  };
}

export type Server = ReturnType<typeof createServer>;
