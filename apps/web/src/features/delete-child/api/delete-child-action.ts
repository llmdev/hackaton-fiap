'use server';

import { deleteChildSchema } from '@rotininha/contracts';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';
import { errorCode, fieldErrorsFromIssues, readFields, type FormState } from '@/shared';

export type DeleteChildField = 'confirmation';

/**
 * Exclui a Criança para sempre (CA-002-09): o core confere o apelido digitado, apaga a foto e o banco
 * apaga o resto em cascata. Deu certo: volta para a Família com o aviso.
 */
export async function deleteChildAction(
  childId: string,
  _previous: FormState<DeleteChildField>,
  formData: FormData,
): Promise<FormState<DeleteChildField>> {
  const { membership } = await requireGuardian();
  const fields = readFields(formData, ['confirmation'] as const);
  const parsed = deleteChildSchema.safeParse(fields);
  if (!parsed.success) {
    return { status: 'error', fieldErrors: fieldErrorsFromIssues(parsed.error.issues), values: fields };
  }
  try {
    await getServer().children.delete(membership.actor, childId, parsed.data.confirmation);
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return known.code === 'child.delete-not-confirmed'
      ? { status: 'error', fieldErrors: { confirmation: known.message }, values: fields }
      : { status: 'error', message: known.message, values: fields };
  }
  redirect('/familia?excluida=1');
}
