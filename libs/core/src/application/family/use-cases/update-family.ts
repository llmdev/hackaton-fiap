import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertGuardianOfFamily, assertSameFamily } from '../../../domain/access/rules/permissions.ts';
import { findGuardian, renameFamily, setFamilyPhoto, type Family } from '../../../domain/family/entities/family.ts';
import { sanitizeImage } from '../../../domain/shared/image.ts';
import type { Clock } from '../../ports/clock.ts';
import type { FileStorage, StoredFile } from '../../ports/file-storage.ts';
import type { IdGenerator } from '../../ports/id-generator.ts';
import type { FamilyHistoryRepository } from '../ports/family-history-repository.ts';
import type { FamilyRepository } from '../ports/family-repository.ts';
import { loadFamily } from './load-family.ts';

export interface UpdateFamilyDeps {
  readonly families: FamilyRepository;
  readonly history: FamilyHistoryRepository;
  readonly files: FileStorage;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

export interface UpdateFamilyCommand {
  readonly name: string;
  /** Nova foto, ainda sem validar; substitui a anterior. */
  readonly photo?: Uint8Array | null;
  /** Tira a foto atual. Ignorado quando vem uma foto nova. */
  readonly removePhoto?: boolean;
}

export interface ReadFamilyPhotoDeps {
  readonly families: FamilyRepository;
  readonly files: FileStorage;
}

/**
 * Qualquer Responsável edita o nome e a foto da Família (spec 002: todos têm as mesmas permissões).
 * A foto é validada e limpa antes de gravar (ADR-0018); trocar ou tirar apaga a anterior. Quando algo
 * muda, a edição vai para o histórico com o nome novo.
 */
export async function updateFamilyUseCase(deps: UpdateFamilyDeps, actor: Actor, command: UpdateFamilyCommand): Promise<Family> {
  assertGuardianOfFamily(actor, actor.familyId);
  const current = await loadFamily(deps.families, actor.familyId);
  const author = findGuardian(current, actor.id);
  let updated = renameFamily(current, command.name);
  const photo = command.photo ? sanitizeImage(command.photo) : null;
  let newKey: string | null = null;
  if (photo) {
    newKey = `families/${current.id}/photo/${deps.ids.next()}`;
    await deps.files.put(newKey, { bytes: photo.bytes, contentType: photo.type });
    updated = setFamilyPhoto(updated, newKey);
  } else if (command.removePhoto) {
    updated = setFamilyPhoto(updated, null);
  }
  if (updated.name === current.name && updated.photoKey === current.photoKey) return current;

  try {
    await deps.families.save(updated);
  } catch (error) {
    // Se a Família não grava, a foto recém-enviada não pode ficar sem dono no armazenamento.
    if (newKey) await deps.files.delete(newKey);
    throw error;
  }
  if (current.photoKey && current.photoKey !== updated.photoKey) await deps.files.delete(current.photoKey);
  await deps.history.append({
    id: deps.ids.next(),
    familyId: current.id,
    occurredAt: deps.clock.now(),
    action: 'family.updated',
    actor: { id: actor.id, role: actor.role, name: author.name },
    subject: { id: current.id, name: updated.name },
  });
  return updated;
}

/** Foto da Família, só para quem é dela (ADR-0018). Nulo quando a Família não tem foto. */
export async function readFamilyPhotoUseCase(deps: ReadFamilyPhotoDeps, actor: Actor): Promise<StoredFile | null> {
  assertSameFamily(actor, actor.familyId);
  const family = await loadFamily(deps.families, actor.familyId);
  return family.photoKey ? deps.files.get(family.photoKey) : null;
}
