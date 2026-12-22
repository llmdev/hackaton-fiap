import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertCanManage, assertGuardianOfFamily, assertSameFamily } from '../../../domain/access/rules/permissions.ts';
import {
  assertDeletionConfirmed,
  createChild,
  setChildPhoto,
  updateChildProfile,
  type Child,
  type ChildProfile,
} from '../../../domain/family/entities/child.ts';
import { toSaoPauloDate } from '../../../domain/shared/calendar-date.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import { sanitizeImage } from '../../../domain/shared/image.ts';
import type { Clock } from '../../ports/clock.ts';
import type { FileStorage, StoredFile } from '../../ports/file-storage.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { ChildRepository } from '../ports/child-repository.ts';

export interface ManageChildrenDeps {
  readonly children: ChildRepository;
  readonly files: FileStorage;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

export interface AddChildCommand extends ChildProfile {
  /** Foto enviada pelo Responsável, ainda sem validar. */
  readonly photo?: Uint8Array | null;
}

export interface UpdateChildCommand extends ChildProfile {
  /** Nova foto, que substitui a anterior. */
  readonly photo?: Uint8Array | null;
  /** Volta para o avatar, apagando a foto atual. Ignorado quando vem uma foto nova. */
  readonly removePhoto?: boolean;
}

/** Crianças da Família, para as telas do Responsável. */
export async function listChildrenUseCase(deps: ManageChildrenDeps, actor: Actor): Promise<Child[]> {
  assertGuardianOfFamily(actor, actor.familyId);
  return deps.children.listByFamily(actor.familyId);
}

export async function findChildUseCase(deps: ManageChildrenDeps, actor: Actor, childId: string): Promise<Child> {
  assertGuardianOfFamily(actor, actor.familyId);
  return loadChild(deps, actor.familyId, childId);
}

/** Só um Responsável cadastra Criança (spec 002). A foto é validada e limpa antes de gravar (ADR-0018). */
export async function addChildUseCase(deps: ManageChildrenDeps, actor: Actor, command: AddChildCommand): Promise<Child> {
  assertCanManage(actor, 'child', actor.familyId);
  const now = deps.clock.now();
  let child = createChild({ ...command, id: deps.ids.next(), familyId: actor.familyId, currentYear: yearOf(now), now });
  const photo = command.photo ? sanitizeImage(command.photo) : null;
  if (photo) {
    const key = photoKey(deps, child);
    await deps.files.put(key, { bytes: photo.bytes, contentType: photo.type });
    child = setChildPhoto(child, key);
  }
  await saveOrDiscardPhoto(deps, child, child.photoKey);
  return child;
}

/** Edita o cadastro. Trocar ou remover a foto apaga a anterior do armazenamento. */
export async function updateChildUseCase(
  deps: ManageChildrenDeps,
  actor: Actor,
  childId: string,
  command: UpdateChildCommand,
): Promise<Child> {
  assertCanManage(actor, 'child', actor.familyId);
  const current = await loadChild(deps, actor.familyId, childId);
  let updated = updateChildProfile(current, command, yearOf(deps.clock.now()));
  const photo = command.photo ? sanitizeImage(command.photo) : null;
  let newKey: string | null = null;
  if (photo) {
    newKey = photoKey(deps, updated);
    await deps.files.put(newKey, { bytes: photo.bytes, contentType: photo.type });
    updated = setChildPhoto(updated, newKey);
  } else if (command.removePhoto) {
    updated = setChildPhoto(updated, null);
  }
  await saveOrDiscardPhoto(deps, updated, newKey);
  if (current.photoKey && current.photoKey !== updated.photoKey) await deps.files.delete(current.photoKey);
  return updated;
}

/**
 * Exclusão definitiva, depois de o Responsável digitar o apelido (CA-002-09). A foto sai primeiro:
 * se algo falhar no meio, a Criança continua listada e a exclusão pode ser repetida, sem deixar foto órfã.
 */
export async function deleteChildUseCase(
  deps: ManageChildrenDeps,
  actor: Actor,
  childId: string,
  typedNickname: string,
): Promise<void> {
  assertCanManage(actor, 'child', actor.familyId);
  const child = await loadChild(deps, actor.familyId, childId);
  assertDeletionConfirmed(child, typedNickname);
  if (child.photoKey) await deps.files.delete(child.photoKey);
  await deps.children.delete(actor.familyId, child.id);
}

/** Foto da Criança, só para quem é da mesma Família (ADR-0018). Nulo quando ela usa o avatar. */
export async function readChildPhotoUseCase(deps: ManageChildrenDeps, actor: Actor, childId: string): Promise<StoredFile | null> {
  assertSameFamily(actor, actor.familyId);
  const child = await loadChild(deps, actor.familyId, childId);
  return child.photoKey ? deps.files.get(child.photoKey) : null;
}

async function loadChild(deps: ManageChildrenDeps, familyId: string, childId: string): Promise<Child> {
  const child = await deps.children.findById(familyId, childId);
  if (!child) throw new DomainError('child.not-in-family', 'Esta criança não faz parte da família.');
  return child;
}

/** Se o cadastro não grava, a foto recém-enviada não pode ficar sem dono no armazenamento. */
async function saveOrDiscardPhoto(deps: ManageChildrenDeps, child: Child, uploadedKey: string | null): Promise<void> {
  try {
    await deps.children.save(child);
  } catch (error) {
    if (uploadedKey) await deps.files.delete(uploadedKey);
    throw error;
  }
}

function photoKey(deps: ManageChildrenDeps, child: Child): string {
  return `families/${child.familyId}/children/${child.id}/${deps.ids.next()}`;
}

function yearOf(now: Date): number {
  return Number(toSaoPauloDate(now).slice(0, 4));
}
