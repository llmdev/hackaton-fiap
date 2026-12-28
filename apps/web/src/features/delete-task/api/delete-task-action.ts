'use server';

import { redirect } from 'next/navigation';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';
import { errorCode, type FormState } from '@/shared';

/**
 * Exclui a Tarefa: ela some da lista agora, as Ocorrências a partir de amanhã deixam de existir e o
 * histórico (inclusive o de hoje) fica guardado. Deu certo: volta para a lista da criança com o aviso.
 */
export async function deleteTaskAction(
  taskId: string,
  _previous: FormState,
  _formData: FormData,
): Promise<FormState> {
  const { membership } = await requireGuardian();
  let childId: string;
  try {
    childId = (await getServer().tasks.delete(membership.actor, taskId))
      .childId;
  } catch (error) {
    const known = errorCode(error);
    if (!known) throw error;
    return { status: 'error', message: known.message };
  }
  redirect(`/tarefas?crianca=${encodeURIComponent(childId)}&aviso=excluida`);
}
