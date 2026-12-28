'use server';

import { taskFormSchema } from '@rotininha/contracts';
import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';
import {
  errorCode,
  fieldErrorsFromIssues,
  readFields,
  type FormState,
} from '@/shared';
import { fieldOfTaskError, type TaskField } from '../model/task-form-errors.ts';

const TEXT_FIELDS = [
  'target',
  'title',
  'icon',
  'skill',
  'period',
  'repeat',
  'date',
  'hasSchedule',
  'start',
  'end',
  'childCanReorder',
  'timing',
  'durationMinutes',
  'minimumTime',
  'limitMinutes',
  'seeds',
  'confirmation',
  'level',
] as const;

function readList(formData: FormData, name: string): string[] {
  return formData
    .getAll(name)
    .filter((value): value is string => typeof value === 'string');
}

/**
 * Cria (taskId nulo) ou edita uma Tarefa. Na edição, o core grava uma revisão que vale a partir de amanhã
 * (CA-001-02); "para todas as crianças" cria uma cópia para cada uma (CA-001-03). Deu certo: volta para a lista.
 */
export async function saveTaskAction(
  taskId: string | null,
  _previous: FormState<TaskField>,
  formData: FormData,
): Promise<FormState<TaskField>> {
  const { membership } = await requireGuardian();
  const fields = readFields(formData, TEXT_FIELDS);
  const parsed = taskFormSchema.safeParse({
    ...fields,
    steps: readList(formData, 'steps'),
    weekdays: readList(formData, 'weekdays'),
  });
  if (!parsed.success) {
    return {
      status: 'error',
      fieldErrors: fieldErrorsFromIssues(parsed.error.issues),
      message: 'Confira os campos marcados.',
    };
  }
  const { target, task } = parsed.data;
  const server = getServer();
  let childId: string;
  let notice: 'criada' | 'criadas' | 'editada';
  try {
    if (taskId) {
      const edited = await server.tasks.edit(membership.actor, taskId, task);
      childId = edited.childId;
      notice = 'editada';
    } else {
      const created = await server.tasks.create(membership.actor, {
        target,
        task,
      });
      childId = created[0]?.childId ?? '';
      notice = created.length > 1 ? 'criadas' : 'criada';
    }
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    const field = fieldOfTaskError(known.code);
    return field
      ? { status: 'error', fieldErrors: { [field]: known.message } }
      : { status: 'error', message: known.message };
  }
  redirect(`/tarefas?crianca=${encodeURIComponent(childId)}&aviso=${notice}`);
}
