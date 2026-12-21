import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';

/** Garante que o Actor é Responsável da Família e que a criança é dessa Família. */
export async function assertGuardianOfChild(children: ChildDirectory, actor: Actor, childId: string): Promise<void> {
  assertGuardianOfFamily(actor, actor.familyId);
  if (!(await children.listChildIds(actor.familyId)).includes(childId)) {
    throw new DomainError('child.not-in-family', 'Esta criança não faz parte da família.');
  }
}

/** A própria criança, ou um Responsável da Família dela, pode ver o progresso e o saldo. */
export async function assertCanViewChild(children: ChildDirectory, actor: Actor, childId: string): Promise<void> {
  if (actor.role === 'crianca') {
    if (actor.id !== childId) throw new DomainError('access.other-child', 'Cada criança vê só o próprio progresso.');
    return;
  }
  await assertGuardianOfChild(children, actor, childId);
}
