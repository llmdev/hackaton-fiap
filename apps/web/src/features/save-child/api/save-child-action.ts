'use server';

import { childFormSchema } from '@rotininha/contracts';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';
import { errorCode, fieldErrorsFromIssues, readFields, type FormState } from '@/shared';
import { fieldOfError, type ChildField } from '../model/child-form-errors.ts';

const FIELDS = ['nickname', 'birthYear', 'avatarTone'] as const;

/**
 * Cadastra (childId nulo) ou edita uma Criança. A foto vai como arquivo e o core confere tipo, tamanho
 * e metadados (ADR-0018). Deu certo: volta para a Família.
 */
export async function saveChildAction(
  childId: string | null,
  _previous: FormState<ChildField>,
  formData: FormData,
): Promise<FormState<ChildField>> {
  const { membership } = await requireGuardian();
  const fields = readFields(formData, FIELDS);
  const parsed = childFormSchema.safeParse(fields);
  if (!parsed.success) {
    return { status: 'error', fieldErrors: fieldErrorsFromIssues(parsed.error.issues), values: fields };
  }
  const file = formData.get('photo');
  const photo = file instanceof File && file.size > 0 ? new Uint8Array(await file.arrayBuffer()) : null;
  const server = getServer();
  try {
    if (childId) {
      await server.children.update(membership.actor, childId, { ...parsed.data, photo, removePhoto: formData.get('removePhoto') === 'on' });
    } else {
      await server.children.add(membership.actor, { ...parsed.data, photo });
    }
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    const field = fieldOfError(known.code);
    return field
      ? { status: 'error', fieldErrors: { [field]: known.message }, values: fields }
      : { status: 'error', message: known.message, values: fields };
  }
  redirect('/familia');
}
