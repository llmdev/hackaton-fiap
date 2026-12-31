import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertCanManage, assertGuardianOfFamily } from '../../../domain/access/rules/permissions.ts';
import {
  chosenChildIds,
  type Commitment,
  type CommitmentChanges,
  type CommitmentInput,
  createCommitment,
  reviseCommitment,
  withoutChild,
} from '../../../domain/commitment/entities/commitment.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { ChildDirectory } from '../../task/ports/child-directory.ts';
import type { CommitmentRepository } from '../ports/commitment-repository.ts';

// Casos de uso de Compromisso para as telas do Responsável (spec 003): recebem o Actor da sessão,
// conferem a permissão no core (a Criança só vê, CA-003-07) e usam sempre a Família do Actor (CA-003-08).

export interface ManageCommitmentsDeps {
  readonly commitments: CommitmentRepository;
  readonly children: ChildDirectory;
  readonly ids: IdGenerator;
}

/** Toda Criança escolhida precisa ser da Família do Responsável. */
async function assertChildrenInFamily(deps: ManageCommitmentsDeps, familyId: string, commitment: Commitment): Promise<void> {
  const familyChildren = new Set(await deps.children.listChildIds(familyId));
  if (chosenChildIds(commitment).some((childId) => !familyChildren.has(childId))) {
    throw new DomainError('commitment.child-not-in-family', 'Esta criança não faz parte da família.');
  }
}

/** Busca o Compromisso só dentro da Família: o de outra Família é tratado como inexistente. */
async function findFamilyCommitment(deps: ManageCommitmentsDeps, familyId: string, id: string): Promise<Commitment> {
  const commitment = await deps.commitments.findById(familyId, id);
  if (!commitment || commitment.familyId !== familyId) {
    throw new DomainError('commitment.not-found', 'Compromisso não encontrado.');
  }
  return commitment;
}

/** Cria o Compromisso na Família do Responsável (CA-003-01). */
export async function createCommitmentUseCase(deps: ManageCommitmentsDeps, actor: Actor, input: CommitmentInput): Promise<Commitment> {
  assertCanManage(actor, 'commitment', actor.familyId);
  const commitment = createCommitment({ id: deps.ids.next(), familyId: actor.familyId, input });
  await assertChildrenInFamily(deps, actor.familyId, commitment);
  await deps.commitments.save(commitment);
  return commitment;
}

/** Edita o Compromisso: muda todas as datas, passadas e futuras (CA-003-05). */
export async function editCommitmentUseCase(
  deps: ManageCommitmentsDeps,
  actor: Actor,
  id: string,
  changes: CommitmentChanges,
): Promise<Commitment> {
  assertCanManage(actor, 'commitment', actor.familyId);
  const edited = reviseCommitment(await findFamilyCommitment(deps, actor.familyId, id), changes);
  await assertChildrenInFamily(deps, actor.familyId, edited);
  await deps.commitments.save(edited);
  return edited;
}

/** Exclui de vez, em todas as datas (CA-003-06). A confirmação é da tela. */
export async function deleteCommitmentUseCase(deps: ManageCommitmentsDeps, actor: Actor, id: string): Promise<void> {
  assertCanManage(actor, 'commitment', actor.familyId);
  const commitment = await findFamilyCommitment(deps, actor.familyId, id);
  await deps.commitments.delete(actor.familyId, commitment.id);
}

/** Um Compromisso da Família, para a tela de edição. */
export async function findCommitmentUseCase(deps: ManageCommitmentsDeps, actor: Actor, id: string): Promise<Commitment> {
  assertGuardianOfFamily(actor, actor.familyId);
  return findFamilyCommitment(deps, actor.familyId, id);
}

/** Todos os Compromissos da Família, ordenados pela data. */
export async function listFamilyCommitmentsUseCase(deps: ManageCommitmentsDeps, actor: Actor): Promise<Commitment[]> {
  assertGuardianOfFamily(actor, actor.familyId);
  const commitments = await deps.commitments.listByFamily(actor.familyId);
  return commitments
    .filter((commitment) => commitment.familyId === actor.familyId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'pt-BR'));
}

export interface ChildRemovalResult {
  /** Compromissos que continuam, sem a Criança. */
  readonly updated: readonly string[];
  /** Compromissos apagados porque ficaram sem nenhuma Criança. */
  readonly deleted: readonly string[];
}

/**
 * Efeito da exclusão de uma Criança (CA-002-09) nos Compromissos (CA-003-10): ela sai de todos em que foi
 * escolhida; o que fica sem nenhuma Criança é apagado; os da Família toda continuam para as outras.
 * O adaptador de banco faz isso na mesma transação da exclusão da Criança.
 */
export async function removeChildFromCommitmentsUseCase(
  deps: Pick<ManageCommitmentsDeps, 'commitments'>,
  actor: Actor,
  childId: string,
): Promise<ChildRemovalResult> {
  assertCanManage(actor, 'child', actor.familyId);
  const updated: string[] = [];
  const deleted: string[] = [];
  for (const commitment of await deps.commitments.listByFamily(actor.familyId)) {
    if (commitment.familyId !== actor.familyId) continue;
    const remaining = withoutChild(commitment, childId);
    if (remaining === commitment) continue;
    if (remaining === null) {
      await deps.commitments.delete(actor.familyId, commitment.id);
      deleted.push(commitment.id);
    } else {
      await deps.commitments.save(remaining);
      updated.push(commitment.id);
    }
  }
  return { updated, deleted };
}
