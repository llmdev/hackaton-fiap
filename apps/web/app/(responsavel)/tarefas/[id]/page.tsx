import { DomainError, toSaoPauloDate } from '@rotininha/core';
import { notFound } from 'next/navigation';
import { TaskEditorPage } from '@/pages/task-editor';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';

export { editTaskMetadata as metadata } from '@/pages/task-editor';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [{ membership }, { id }] = await Promise.all([requireGuardian(), params]);
  const server = getServer();
  // Tarefa de outra Família, excluída ou inexistente: a mesma página 404 (CA-002-08).
  const task = await server.tasks.find(membership.actor, id).catch((error: unknown) => {
    if (error instanceof DomainError) notFound();
    throw error;
  });
  if (task.endsFrom !== null) notFound();
  const children = await server.children.list(membership.actor);
  return <TaskEditorPage familyChildren={children} task={task} today={toSaoPauloDate(new Date())} />;
}
