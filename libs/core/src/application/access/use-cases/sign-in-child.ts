import type { Actor } from '../../../domain/access/entities/actor.ts';
import { validateDrawnPattern, type DrawnPattern } from '../../../domain/access/entities/drawn-pattern.ts';
import { canVerifyAttempt, failurePausesLogin, lockEnd } from '../../../domain/access/entities/pattern-lock.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { AccessDeps } from './access-deps.ts';
import { findLinkedDevice } from './link-device.ts';
import { loadChild } from './manage-child-pattern.ts';

export interface PatternSignInCommand {
  /** Token do Aparelho vinculado, que vem num cabeçalho próprio. */
  readonly deviceToken: string;
  readonly childId: string;
  readonly pattern: readonly number[];
}

/** Erro de login pausado, com o horário em que a Criança pode tentar de novo. */
export class PatternLockedError extends DomainError {
  readonly lockedUntil: Date;

  constructor(lockedUntil: Date) {
    super('pattern.locked', 'Vamos dar uma pausa. Daqui a pouco você tenta de novo, ou chame um responsável.');
    this.name = 'PatternLockedError';
    this.lockedUntil = lockedUntil;
  }
}

/**
 * Login da Criança pelo Padrão de desenho (ADR-0017, regras 4 a 6). Só num Aparelho vinculado, só para
 * Criança da Família do aparelho. Errar 5 vezes seguidas pausa o login por 5 minutos e avisa os
 * Responsáveis; acertar zera os erros. Devolve o Actor da Criança, que o adaptador converte em sessão.
 *
 * Contra rajadas de pedidos ao mesmo tempo (ADR-0028), a tentativa é reservada de forma atômica ANTES de
 * verificar o desenho: só as 5 primeiras reservas são verificadas, e durante a pausa nenhuma é.
 */
export async function signInWithPatternUseCase(deps: AccessDeps, command: PatternSignInCommand): Promise<Actor> {
  const device = await findLinkedDevice(deps, command.deviceToken);
  const child = await loadChild(deps, device.familyId, command.childId);
  const credential = await deps.credentials.find(device.familyId, child.id);
  if (!credential?.patternHash) {
    throw new DomainError('pattern.not-set', 'Ainda não há desenho para você. Peça a um responsável para criar o seu.');
  }
  const now = deps.clock.now();
  const pause = async (): Promise<never> => {
    const lock = await deps.credentials.pauseIfUnpaused(device.familyId, child.id, lockEnd(now), now);
    if (lock.paused) {
      await deps.patternLockAlerts.send({ familyId: device.familyId, childId: child.id, childNickname: child.nickname, lockedUntil: lock.lockedUntil });
    }
    throw new PatternLockedError(lock.lockedUntil);
  };

  const attempt = await deps.credentials.reserveAttempt(device.familyId, child.id, now);
  if (attempt === null) return pause(); // já pausado: devolve a pausa vigente, sem novo alerta
  if (!canVerifyAttempt(attempt)) return pause();

  const pattern = parsePattern(command.pattern);
  if (pattern && (await deps.hasher.verify(pattern, credential.patternHash))) {
    await deps.credentials.clearAttempts(device.familyId, child.id, attempt, now);
    return { role: 'crianca', id: child.id, familyId: device.familyId };
  }
  if (failurePausesLogin(attempt)) return pause();
  throw new DomainError('pattern.wrong', 'Esse desenho não é o seu. Tente de novo com calma.');
}

export interface SignInWithoutPatternCommand {
  readonly deviceToken: string;
  readonly childId: string;
}

/**
 * "Entrar sem desenho" (ADR-0017, regra 7): o Responsável, logado no Aparelho vinculado da própria Família,
 * escolhe a Criança, e o app passa a guardar a sessão dela. Só com a preferência ligada.
 */
export async function signInWithoutPatternUseCase(
  deps: Pick<AccessDeps, 'devices' | 'credentials' | 'children'>,
  actor: Actor,
  command: SignInWithoutPatternCommand,
): Promise<Actor> {
  const device = await findLinkedDevice(deps, command.deviceToken);
  assertGuardianOfFamily(actor, device.familyId);
  const child = await loadChild(deps, device.familyId, command.childId);
  const credential = await deps.credentials.find(device.familyId, child.id);
  if (!credential?.signInWithoutPattern) {
    throw new DomainError('pattern.required', 'Esta criança entra com o desenho. Ligue "Entrar sem desenho" no cadastro dela.');
  }
  return { role: 'crianca', id: child.id, familyId: device.familyId };
}

/**
 * Converte a sessão de uma Criança em Actor (ADR-0017, regra 9). A sessão só vale junto com um Aparelho
 * vinculado da Família dela: desvincular o aparelho encerra o acesso da Criança por ele.
 */
export async function findChildActorUseCase(
  deps: Pick<AccessDeps, 'devices' | 'credentials'>,
  userId: string,
  deviceToken: string | null,
): Promise<Actor | null> {
  const familyId = await deps.credentials.findFamilyOfChild(userId);
  if (!familyId || !deviceToken) return null;
  const device = await deps.devices.findByToken(deviceToken);
  if (!device || device.revokedAt || device.familyId !== familyId) return null;
  return { role: 'crianca', id: userId, familyId };
}

function parsePattern(points: readonly number[]): DrawnPattern | null {
  try {
    return validateDrawnPattern(points);
  } catch (error) {
    // Um desenho malformado é só um desenho errado: conta como erro, sem dizer o que está fora da regra.
    if (error instanceof DomainError) return null;
    throw error;
  }
}
