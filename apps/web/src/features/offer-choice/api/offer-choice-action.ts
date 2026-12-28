'use server';

import { choiceFormSchema } from '@rotininha/contracts';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';
import {
  errorCode,
  fieldErrorsFromIssues,
  readFields,
  type FormState,
} from '@/shared';

export type ChoiceField = 'date' | 'period' | 'taskIds';

/** Oferece uma Escolha à criança (CA-001-19): ela escolhe uma das Tarefas e as outras somem daquele dia. */
export async function offerChoiceAction(
  childId: string,
  _previous: FormState<ChoiceField>,
  formData: FormData,
): Promise<FormState<ChoiceField>> {
  const { membership } = await requireGuardian();
  const fields = readFields(formData, ['date', 'period'] as const);
  const taskIds = formData
    .getAll('taskIds')
    .filter((value): value is string => typeof value === 'string');
  const parsed = choiceFormSchema.safeParse({ ...fields, childId, taskIds });
  if (!parsed.success) {
    return {
      status: 'error',
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
    };
  }
  try {
    await getServer().tasks.offerChoice(membership.actor, parsed.data);
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return known.code === 'choice.date-in-past'
      ? { status: 'error', fieldErrors: { date: known.message } }
      : { status: 'error', fieldErrors: { taskIds: known.message } };
  }
  redirect(`/tarefas?crianca=${encodeURIComponent(childId)}&aviso=escolha`);
}
