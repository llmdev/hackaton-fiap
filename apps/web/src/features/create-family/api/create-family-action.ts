'use server';

import { createFamilySchema } from '@rotininha/contracts';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requirePersonWithoutFamily, ROUTES } from '@/server/session';
import { errorCode, fieldErrorsFromIssues, readFields, type FormState } from '@/shared';

export type CreateFamilyField = 'name';

/** Primeiro acesso: cria a Família, e quem cria vira o primeiro Responsável, sem poderes extras. */
export async function createFamilyAction(
  _previous: FormState<CreateFamilyField>,
  formData: FormData,
): Promise<FormState<CreateFamilyField>> {
  const person = await requirePersonWithoutFamily();
  const fields = readFields(formData, ['name'] as const);
  const parsed = createFamilySchema.safeParse(fields);
  if (!parsed.success) {
    return { status: 'error', fieldErrors: fieldErrorsFromIssues(parsed.error.issues), values: fields };
  }
  try {
    await getServer().family.create({ person: { userId: person.user.id, name: person.user.name }, name: parsed.data.name });
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', message: known.message, values: fields };
  }
  redirect(ROUTES.home);
}
