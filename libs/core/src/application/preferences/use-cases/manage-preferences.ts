import type { Actor } from '../../../domain/access/entities/actor.ts';
import { assertChild } from '../../../domain/access/rules/permissions.ts';
import {
  DEFAULT_PREFERENCES,
  applyPreferenceChanges,
  type AccessibilityPreferences,
  type PreferenceChanges,
} from '../../../domain/preferences/entities/accessibility-preferences.ts';
import { assertCanChangePreferences, assertOwnPreferences, type PreferenceKey } from '../../../domain/preferences/rules/preference-permissions.ts';
import { DomainError } from '../../../domain/shared/domain-error.ts';
import type { ChildCredentialRepository } from '../../access/ports/child-credential-repository.ts';
import { loadChild, setSignInWithoutPatternUseCase } from '../../access/use-cases/manage-child-pattern.ts';
import type { ChildRepository } from '../../family/ports/child-repository.ts';
import type { PreferencesRepository } from '../ports/preferences-repository.ts';

export interface PreferencesDeps {
  readonly preferences: PreferencesRepository;
  readonly credentials: ChildCredentialRepository;
  readonly children: ChildRepository;
}

/** Preferências de uma Criança. "Entrar sem desenho" só aparece para o Responsável: a Criança nunca vê. */
export interface ChildPreferences {
  readonly childId: string;
  readonly preferences: AccessibilityPreferences;
  readonly signInWithoutPattern?: boolean;
}

/** O que mudar: itens de acessibilidade e, só para o Responsável, "Entrar sem desenho". */
export type ChildPreferenceChanges = PreferenceChanges & { readonly signInWithoutPattern?: unknown };

/** Lê as preferências de uma Criança: o Responsável da Família, ou a própria Criança. */
export async function getChildPreferencesUseCase(deps: PreferencesDeps, actor: Actor, childId: string): Promise<ChildPreferences> {
  // A Família é sempre a da sessão: Criança de outra Família não é achada (child.not-in-family, CA-002-08).
  assertOwnPreferences(actor, childId);
  await loadChild(deps, actor.familyId, childId);
  const preferences = (await deps.preferences.find(actor.familyId, childId)) ?? DEFAULT_PREFERENCES;
  if (actor.role !== 'responsavel') return { childId, preferences };
  const credential = await deps.credentials.find(actor.familyId, childId);
  return { childId, preferences, signInWithoutPattern: credential?.signInWithoutPattern ?? false };
}

/**
 * Muda as preferências de uma Criança (ADR-0022, regra 4; CA-002-12). Valida tudo antes de gravar:
 * permissão, Criança da Família e valores. "Entrar sem desenho" continua na credencial (ADR-0030) e é
 * gravado pelo caso de uso dela; depois vêm as preferências.
 */
export async function updateChildPreferencesUseCase(
  deps: PreferencesDeps,
  actor: Actor,
  childId: string,
  changes: ChildPreferenceChanges,
): Promise<ChildPreferences> {
  const { signInWithoutPattern, ...rest } = changes;
  const keys = Object.entries(changes)
    .filter(([, value]) => value !== undefined)
    .map(([key]) => key as PreferenceKey);
  assertCanChangePreferences(actor, actor.familyId, childId, keys);
  await loadChild(deps, actor.familyId, childId);
  const current = (await deps.preferences.find(actor.familyId, childId)) ?? DEFAULT_PREFERENCES;
  const next = applyPreferenceChanges(current, rest);
  if (signInWithoutPattern !== undefined && typeof signInWithoutPattern !== 'boolean') {
    throw new DomainError('preferences.invalid', 'Essa opção de acessibilidade não existe.');
  }

  if (signInWithoutPattern !== undefined) await setSignInWithoutPatternUseCase(deps, actor, childId, signInWithoutPattern);
  await deps.preferences.save(actor.familyId, childId, next);
  return getChildPreferencesUseCase(deps, actor, childId);
}

/** A Criança da sessão lê as próprias preferências, para o app aplicar no tema. */
export async function getMyPreferencesUseCase(deps: PreferencesDeps, actor: Actor): Promise<ChildPreferences> {
  assertChild(actor);
  return getChildPreferencesUseCase(deps, actor, actor.id);
}

/** A Criança da sessão troca a paleta ou o som (CA-002-12). */
export async function updateMyPreferencesUseCase(deps: PreferencesDeps, actor: Actor, changes: ChildPreferenceChanges): Promise<ChildPreferences> {
  assertChild(actor);
  return updateChildPreferencesUseCase(deps, actor, actor.id, changes);
}
