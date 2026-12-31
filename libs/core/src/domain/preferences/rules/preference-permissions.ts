import type { Actor } from '../../access/entities/actor.ts';
import { assertGuardianOfFamily, assertSameFamily } from '../../access/rules/permissions.ts';
import { DomainError } from '../../shared/domain-error.ts';
import type { PreferenceName } from '../entities/accessibility-preferences.ts';

/** O que se pode mudar nas preferências: os itens de acessibilidade e "Entrar sem desenho" (ADR-0017, regra 7). */
export type PreferenceKey = PreferenceName | 'signInWithoutPattern';

/** O que a Criança troca sozinha no app (ADR-0022, regra 4). O resto é do Responsável, no web. */
export const CHILD_EDITABLE_PREFERENCES: readonly PreferenceKey[] = ['palette', 'sound'];

/**
 * Quem pode mudar as preferências de uma Criança (CA-002-12):
 * - o Responsável da Família muda todas;
 * - a Criança muda só a paleta e o som, e só as dela.
 * Recusa com `access.child-preference-not-allowed` o que a Criança não pode mudar.
 */
export function assertCanChangePreferences(actor: Actor, familyId: string, childId: string, keys: readonly PreferenceKey[]): void {
  assertSameFamily(actor, familyId);
  if (actor.role === 'responsavel') {
    assertGuardianOfFamily(actor, familyId);
    return;
  }
  assertOwnPreferences(actor, childId);
  if (keys.some((key) => !CHILD_EDITABLE_PREFERENCES.includes(key))) {
    throw new DomainError(
      'access.child-preference-not-allowed',
      'Essa preferência só um responsável muda. Você pode trocar as cores e o som.',
    );
  }
}

/** A Criança só lê e muda as próprias preferências. */
export function assertOwnPreferences(actor: Actor, childId: string): void {
  if (actor.role === 'crianca' && actor.id !== childId) {
    throw new DomainError('access.other-child', 'Estas preferências são de outra criança.');
  }
}
