'use server';

import { updateFamilySchema } from '@rotininha/contracts';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';
import { errorCode, fieldErrorsFromIssues, readFields, type FormState } from '@/shared';
import { fieldOfError, type FamilyField } from '../model/family-form-errors.ts';

/**
 * Edita o nome e a foto da Família. A foto vai como arquivo e o core confere tipo, tamanho e metadados
 * (ADR-0018). Deu certo: volta para a Família, que mostra o nome novo.
 */
export async function editFamilyAction(_previous: FormState<FamilyField>, formData: FormData): Promise<FormState<FamilyField>> {
  const { membership } = await requireGuardian();
  const fields = readFields(formData, ['name', 'removePhoto'] as const);
  const values = { name: fields.name };
  const parsed = updateFamilySchema.safeParse(fields);
  if (!parsed.success) {
    return { status: 'error', fieldErrors: fieldErrorsFromIssues(parsed.error.issues), values };
  }
  const file = formData.get('photo');
  const photo = file instanceof File && file.size > 0 ? new Uint8Array(await file.arrayBuffer()) : null;
  try {
    await getServer().family.update(membership.actor, { name: parsed.data.name, photo, removePhoto: parsed.data.removePhoto });
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    const field = fieldOfError(known.code);
    return field
      ? { status: 'error', fieldErrors: { [field]: known.message }, values }
      : { status: 'error', message: known.message, values };
  }
  // O nome da Família aparece no menu do layout do Responsável.
  revalidatePath('/', 'layout');
  redirect('/familia');
}
