'use server';

import { preferencesFormSchema } from '@rotininha/contracts';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';
import { errorCode, readFields, type FormState } from '@/shared';

export type PreferencesField = 'fontSize' | 'colorMode' | 'palette';

const FIELDS = ['fontSize', 'colorMode', 'palette', 'highContrast', 'dyslexiaFont', 'simpleMode', 'reducedMotion', 'sound', 'signInWithoutPattern'] as const;

/**
 * Salva as Preferências de acessibilidade de uma Criança (ADR-0022): o Responsável muda todas, inclusive
 * "Entrar sem desenho". Fica na mesma página, com o aviso de que o app já usa as novas na próxima abertura.
 */
export async function savePreferencesAction(
  childId: string,
  _previous: FormState<PreferencesField>,
  formData: FormData,
): Promise<FormState<PreferencesField>> {
  const { membership } = await requireGuardian();
  // Interruptor desligado não vai no FormData: chega como texto vazio e vira `false`.
  const parsed = preferencesFormSchema.safeParse(readFields(formData, FIELDS));
  if (!parsed.success) return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Confira as opções escolhidas.' };
  try {
    await getServer().preferences.update(membership.actor, childId, parsed.data);
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', message: known.message };
  }
  return { status: 'success', message: 'Preferências salvas. O app usa as novas na próxima vez que abrir.' };
}
