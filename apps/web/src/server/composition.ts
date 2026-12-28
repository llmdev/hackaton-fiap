// Raiz de composição (ADR-0012): monta os casos de uso do core com os adaptadores reais.
// Route Handlers e Server Actions usam só o que sai daqui; nunca o banco ou um repositório direto.
import {
  DomainError,
  acceptInviteUseCase,
  addChildUseCase,
  chooseMyTaskUseCase,
  createFamilyTaskUseCase,
  createFamilyUseCase,
  createInviteUseCase,
  deleteChildUseCase,
  deleteFamilyTaskUseCase,
  editFamilyTaskUseCase,
  findChildUseCase,
  findFamilyTaskUseCase,
  findGuardianMembershipUseCase,
  getMyDayUseCase,
  getChildPreferencesUseCase,
  getMyPreferencesUseCase,
  linkDeviceUseCase,
  listChildTasksUseCase,
  listChildrenUseCase,
  listDeviceChildrenUseCase,
  listFamilyHistoryUseCase,
  offerFamilyChoiceUseCase,
  previewInviteUseCase,
  readChildPhotoUseCase,
  readFamilyPhotoUseCase,
  reorderMyTaskUseCase,
  removeGuardianUseCase,
  setChildPatternUseCase,
  setSignInWithoutPatternUseCase,
  signInWithPatternUseCase,
  signInWithoutPatternUseCase,
  unlinkDeviceUseCase,
  unlockChildPatternUseCase,
  updateChildUseCase,
  updateFamilyUseCase,
  updateChildPreferencesUseCase,
  updateMyPreferencesUseCase,
  type AcceptInviteCommand,
  type Actor,
  type AddChildCommand,
  type ChooseMyTaskCommand,
  type ChildPreferenceChanges,
  type Clock,
  type CreateFamilyCommand,
  type CreateFamilyTaskCommand,
  type DeviceTokenGenerator,
  type FileStorage,
  type IdGenerator,
  type InviteCodeGenerator,
  type OfferFamilyChoiceCommand,
  type PatternHasher,
  type PatternLockAlerts,
  type ReorderMyTaskCommand,
  type TaskChanges,
  type UpdateChildCommand,
  type UpdateFamilyCommand,
} from '@rotininha/core';
import { createGuardianAccounts } from './account/guardian-accounts.ts';
import { childUsers } from './infrastructure/access/child-users.ts';
import { DrizzleChildCredentialRepository } from './infrastructure/access/drizzle-child-credential-repository.ts';
import { DrizzleDeviceRepository } from './infrastructure/access/drizzle-device-repository.ts';
import { logPatternLockAlerts } from './infrastructure/access/log-pattern-lock-alerts.ts';
import { scryptPatternHasher } from './infrastructure/access/pattern-hasher.ts';
import { authEnvFromProcess, createAuth, type AuthConfig } from './infrastructure/auth/create-auth.ts';
import { logPasswordResetMailer } from './infrastructure/auth/password-reset-mailer.ts';
import { DrizzleChildRepository } from './infrastructure/child/drizzle-child-repository.ts';
import type { Database } from './infrastructure/db/client.ts';
import { inTransaction, type TransactionScope } from './infrastructure/db/transaction.ts';
import { DrizzleFamilyHistoryRepository } from './infrastructure/family/drizzle-family-history-repository.ts';
import { DrizzleFamilyRepository } from './infrastructure/family/drizzle-family-repository.ts';
import { DrizzleInviteRepository } from './infrastructure/family/drizzle-invite-repository.ts';
import { DrizzleIdempotencyStore } from './infrastructure/idempotency/drizzle-idempotency-store.ts';
import { DrizzleAchievementRepository } from './infrastructure/progress/drizzle-achievement-repository.ts';
import { DrizzleSkillDayRepository } from './infrastructure/progress/drizzle-skill-day-repository.ts';
import { noHelpRequests } from './infrastructure/progress/no-help-requests.ts';
import { DrizzleExchangeRequestRepository } from './infrastructure/rewards/drizzle-exchange-request-repository.ts';
import { DrizzleRewardRepository } from './infrastructure/rewards/drizzle-reward-repository.ts';
import { DrizzleSeedLedger } from './infrastructure/seeds/drizzle-seed-ledger.ts';
import { DrizzlePreferencesRepository } from './infrastructure/preferences/drizzle-preferences-repository.ts';
import { fileStorageFromEnv } from './infrastructure/storage/file-storage-from-env.ts';
import { randomDeviceTokens, randomIds, randomInviteCodes, systemClock } from './infrastructure/system/system-ports.ts';
import { DrizzleChoiceRepository } from './infrastructure/task/drizzle-choice-repository.ts';
import { DrizzleOccurrenceRepository } from './infrastructure/task/drizzle-occurrence-repository.ts';
import { DrizzleTaskRepository } from './infrastructure/task/drizzle-task-repository.ts';

/** Portas que não dependem do banco; os testes trocam por versões determinísticas. */
export interface SystemPorts {
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly codes: InviteCodeGenerator;
  /** Fotos (ADR-0018): Vercel Blob privado ou disco local, conforme o ambiente. */
  readonly files: FileStorage;
  /** Tokens dos Aparelhos vinculados (ADR-0030). */
  readonly deviceTokens: DeviceTokenGenerator;
  /** Alerta de login por padrão pausado; até a central de Alertas (#26), vai para o log. */
  readonly patternLockAlerts: PatternLockAlerts;
  /** Hash do Padrão de desenho (scrypt); os testes de integração o embrulham para contar verificações. */
  readonly patternHasher: PatternHasher;
}

/** Trava a Criança quando é ela quem age; para outro papel, o caso de uso recusa antes de qualquer escrita. */
function childScope(actor: Actor): TransactionScope | undefined {
  return actor.role === 'crianca' ? { childId: actor.id, familyId: actor.familyId } : undefined;
}

export function createServer(db: Database, system: Partial<SystemPorts> = {}, authConfig: Partial<AuthConfig> = {}) {
  const ports = {
    families: new DrizzleFamilyRepository(db),
    invites: new DrizzleInviteRepository(db),
    history: new DrizzleFamilyHistoryRepository(db),
    children: new DrizzleChildRepository(db),
    preferences: new DrizzlePreferencesRepository(db),
    clock: system.clock ?? systemClock,
    ids: system.ids ?? randomIds,
    codes: system.codes ?? randomInviteCodes,
    files: system.files ?? fileStorageFromEnv(),
    tasks: new DrizzleTaskRepository(db),
    choices: new DrizzleChoiceRepository(db),
    occurrences: new DrizzleOccurrenceRepository(db),
    seeds: new DrizzleSeedLedger(db),
    // Progresso, loja e idempotência (ADR-0035): base comum de Concluir/confirmar, Loja e Meu progresso.
    idempotency: new DrizzleIdempotencyStore(db),
    skillDays: new DrizzleSkillDayRepository(db),
    achievements: new DrizzleAchievementRepository(db),
    helpRequests: noHelpRequests,
    rewards: new DrizzleRewardRepository(db),
    exchangeRequests: new DrizzleExchangeRequestRepository(db),
    devices: new DrizzleDeviceRepository(db),
    credentials: new DrizzleChildCredentialRepository(db),
    hasher: system.patternHasher ?? scryptPatternHasher,
    deviceTokens: system.deviceTokens ?? randomDeviceTokens,
    patternLockAlerts: system.patternLockAlerts ?? logPatternLockAlerts,
  };
  /** Roda casos de uso numa transação só; com `scope.childId`, trava a criança antes (ADR-0035). */
  const transactional = <T>(fn: () => Promise<T>, scope?: TransactionScope): Promise<T> => inTransaction(db, () => fn(), scope);
  const config: AuthConfig = { ...authEnvFromProcess(), mailer: logPasswordResetMailer, ...authConfig };
  // Login da Criança (ADR-0030): o plugin do Better Auth recebe os casos de uso já montados.
  const auth = createAuth(db, config, {
    signInWithPattern: (command) => signInWithPatternUseCase(ports, command),
    signInWithoutPattern: async (guardianUserId, command) => {
      const membership = await findGuardianMembershipUseCase(ports, guardianUserId);
      if (!membership) throw new DomainError('access.child-not-allowed', 'Só um Responsável pode fazer esta ação.');
      return signInWithoutPatternUseCase(ports, membership.actor, command);
    },
    ensureChildUser: childUsers(db).ensure,
  });

  return {
    /** Better Auth: só o Route Handler de /api/auth usa direto. */
    auth,
    /** Endereço público do web, base dos links de Convite. */
    baseURL: config.baseURL,
    transactional,
    accounts: createGuardianAccounts(auth, ports),
    family: {
      create: (command: CreateFamilyCommand) => createFamilyUseCase(ports, command),
      createInvite: (actor: Actor) => createInviteUseCase(ports, actor),
      previewInvite: (code: string) => previewInviteUseCase(ports, code),
      acceptInvite: (command: AcceptInviteCommand) => acceptInviteUseCase(ports, command),
      removeGuardian: (actor: Actor, guardianId: string) => removeGuardianUseCase(ports, actor, guardianId),
      listHistory: (actor: Actor) => listFamilyHistoryUseCase(ports, actor),
      update: (actor: Actor, command: UpdateFamilyCommand) => updateFamilyUseCase(ports, actor, command),
      readPhoto: (actor: Actor) => readFamilyPhotoUseCase(ports, actor),
    },
    children: {
      list: (actor: Actor) => listChildrenUseCase(ports, actor),
      find: (actor: Actor, childId: string) => findChildUseCase(ports, actor, childId),
      add: (actor: Actor, command: AddChildCommand) => addChildUseCase(ports, actor, command),
      update: (actor: Actor, childId: string, command: UpdateChildCommand) => updateChildUseCase(ports, actor, childId, command),
      delete: (actor: Actor, childId: string, typedNickname: string) => deleteChildUseCase(ports, actor, childId, typedNickname),
      readPhoto: (actor: Actor, childId: string) => readChildPhotoUseCase(ports, actor, childId),
    },
    /** Preferências de acessibilidade (ADR-0022, ADR-0033): o Responsável no web, a Criança no app (`Mine`). */
    preferences: {
      get: (actor: Actor, childId: string) => getChildPreferencesUseCase(ports, actor, childId),
      update: (actor: Actor, childId: string, changes: ChildPreferenceChanges) => updateChildPreferencesUseCase(ports, actor, childId, changes),
      getMine: (actor: Actor) => getMyPreferencesUseCase(ports, actor),
      updateMine: (actor: Actor, changes: ChildPreferenceChanges) => updateMyPreferencesUseCase(ports, actor, changes),
    },
    tasks: {
      list: (actor: Actor, childId: string) => listChildTasksUseCase(ports, actor, childId),
      find: (actor: Actor, taskId: string) => findFamilyTaskUseCase(ports, actor, taskId),
      create: (actor: Actor, command: CreateFamilyTaskCommand) => createFamilyTaskUseCase(ports, actor, command),
      edit: (actor: Actor, taskId: string, changes: TaskChanges) => editFamilyTaskUseCase(ports, actor, taskId, changes),
      delete: (actor: Actor, taskId: string) => deleteFamilyTaskUseCase(ports, actor, taskId),
      offerChoice: (actor: Actor, command: OfferFamilyChoiceCommand) => offerFamilyChoiceUseCase(ports, actor, command),
    },
    /** "Meu dia" e "Eu escolho" pela sessão da Criança (ADR-0031). As ações devolvem o dia já atualizado. */
    myDay: {
      get: (actor: Actor) => getMyDayUseCase(ports, actor),
      // Grava e relê numa transação com a Criança travada: dois toques seguidos não se cruzam (ADR-0035).
      choose: (actor: Actor, command: ChooseMyTaskCommand) =>
        transactional(async () => {
          await chooseMyTaskUseCase(ports, actor, command);
          return getMyDayUseCase(ports, actor);
        }, childScope(actor)),
      reorder: (actor: Actor, command: ReorderMyTaskCommand) =>
        transactional(async () => {
          await reorderMyTaskUseCase(ports, actor, command);
          return getMyDayUseCase(ports, actor);
        }, childScope(actor)),
    },
    /** Acesso da Criança no mobile (ADR-0017, ADR-0030). O login em si fica no plugin do Better Auth. */
    access: {
      linkDevice: (actor: Actor) => linkDeviceUseCase(ports, actor),
      unlinkDevice: (actor: Actor, deviceToken: string) => unlinkDeviceUseCase(ports, actor, deviceToken),
      deviceChildren: (deviceToken: string) => listDeviceChildrenUseCase(ports, deviceToken),
      setPattern: (actor: Actor, childId: string, pattern: readonly number[]) => setChildPatternUseCase(ports, actor, childId, pattern),
      unlock: (actor: Actor, childId: string) => unlockChildPatternUseCase(ports, actor, childId),
      setSignInWithoutPattern: (actor: Actor, childId: string, enabled: boolean) =>
        setSignInWithoutPatternUseCase(ports, actor, childId, enabled),
    },
  };
}

export type Server = ReturnType<typeof createServer>;
