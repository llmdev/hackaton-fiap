'use server';

import { removeGuardianSchema } from '@rotininha/contracts';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';
import { errorCode, readFields, type FormState } from '@/shared';

/**
 * Tira outro Responsável da Família. O core recusa o último (CA-002-05) e grava a remoção no histórico
 * com o nome de quem saiu (CA-002-06). Quem saiu continua com a conta, mas sem Família: na próxima
 * página, a guarda da sessão o leva para criar uma Família.
 */
export async function removeGuardianAction(_previous: FormState, formData: FormData): Promise<FormState> {
  const { membership } = await requireGuardian();
  const parsed = removeGuardianSchema.safeParse(readFields(formData, ['guardianId'] as const));
  if (!parsed.success) return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Escolha quem vai sair da família.' };
  try {
    await getServer().family.removeGuardian(membership.actor, parsed.data.guardianId);
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', message: known.message };
  }
  redirect('/familia?removido=1');
}
