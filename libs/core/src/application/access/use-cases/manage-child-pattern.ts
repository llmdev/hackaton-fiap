import type { Actor } from '../../../domain/access/entities/actor.ts';
import { emptyChildCredential, type ChildCredential } from '../../../domain/access/entities/child-credential.ts';
import { validateDrawnPattern } from '../../../domain/access/entities/drawn-pattern.ts';
import { UNLOCKED } from '../../../domain/access/entities/pattern-lock.ts';
import { assertCanManage } from '../../../domain/access/rules/permissions.ts';
import type { Child } from '../../../domain/family/entities/child.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { AccessDeps } from './access-deps.ts';

type CredentialDeps = Pick<AccessDeps, 'credentials' | 'children'>;

/**
 * Cadastra ou redefine o Padrão de desenho de uma Criança. Só o Responsável da Família (ADR-0017, regra 6);
 * guarda só o hash e tira qualquer pausa que houvesse.
 */
export async function setChildPatternUseCase(
  deps: CredentialDeps & Pick<AccessDeps, 'hasher'>,
  actor: Actor,
  childId: string,
  points: readonly number[],
): Promise<void> {
  const credential = await loadCredential(deps, actor, childId);
  const pattern = validateDrawnPattern(points);
  const patternHash = await deps.hasher.hash(pattern);
  await deps.credentials.save({ ...credential, ...UNLOCKED, patternHash });
}

/** O Responsável destrava na hora o login pausado (ADR-0017, regra 6). */
export async function unlockChildPatternUseCase(deps: CredentialDeps, actor: Actor, childId: string): Promise<void> {
  const credential = await loadCredential(deps, actor, childId);
  await deps.credentials.save({ ...credential, ...UNLOCKED });
}

/** Liga ou desliga "Entrar sem desenho", preferência de acessibilidade da Criança (ADR-0017, regra 7). */
export async function setSignInWithoutPatternUseCase(
  deps: CredentialDeps,
  actor: Actor,
  childId: string,
  enabled: boolean,
): Promise<void> {
  const credential = await loadCredential(deps, actor, childId);
  await deps.credentials.save({ ...credential, signInWithoutPattern: enabled });
}

async function loadCredential(deps: CredentialDeps, actor: Actor, childId: string): Promise<ChildCredential> {
  assertCanManage(actor, 'child', actor.familyId);
  await loadChild(deps, actor.familyId, childId);
  return (await deps.credentials.find(actor.familyId, childId)) ?? emptyChildCredential(actor.familyId, childId);
}

export async function loadChild(deps: Pick<AccessDeps, 'children'>, familyId: string, childId: string): Promise<Child> {
  const child = await deps.children.findById(familyId, childId);
  if (!child) throw new DomainError('child.not-in-family', 'Esta criança não faz parte da família.');
  return child;
}
