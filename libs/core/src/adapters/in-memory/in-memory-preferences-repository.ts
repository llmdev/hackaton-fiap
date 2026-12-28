import type { PreferencesRepository } from '../../application/preferences/ports/preferences-repository.ts';
import type { AccessibilityPreferences } from '../../domain/preferences/entities/accessibility-preferences.ts';

/** Preferências em memória, por Família e Criança, como o adaptador do banco. */
export class InMemoryPreferencesRepository implements PreferencesRepository {
  private readonly saved = new Map<string, AccessibilityPreferences>();

  async find(familyId: string, childId: string): Promise<AccessibilityPreferences | null> {
    return this.saved.get(key(familyId, childId)) ?? null;
  }

  async save(familyId: string, childId: string, preferences: AccessibilityPreferences): Promise<void> {
    this.saved.set(key(familyId, childId), preferences);
  }
}

const key = (familyId: string, childId: string) => `${familyId}/${childId}`;
