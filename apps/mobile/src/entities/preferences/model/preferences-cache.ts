import { accessibilityPreferencesSchema, type AccessibilityPreferencesDto } from '@rotininha/contracts';
import * as SecureStore from 'expo-secure-store';

// Último valor das preferências de cada Criança no aparelho (ADR-0022: enquanto a API não volta, vale o
// cache). Não é fonte da verdade: o servidor sobrescreve a cada entrada.

const key = (childId: string) => `rotininha.prefs.${childId.replace(/[^A-Za-z0-9._-]/g, '_')}`;

export async function readCachedPreferences(childId: string): Promise<AccessibilityPreferencesDto | null> {
  const raw = await SecureStore.getItemAsync(key(childId)).catch(() => null);
  if (!raw) return null;
  try {
    const parsed = accessibilityPreferencesSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function writeCachedPreferences(childId: string, preferences: AccessibilityPreferencesDto): Promise<void> {
  await SecureStore.setItemAsync(key(childId), JSON.stringify(preferences)).catch(() => undefined);
}
