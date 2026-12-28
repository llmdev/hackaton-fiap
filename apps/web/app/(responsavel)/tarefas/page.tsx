import { toSaoPauloDate } from '@rotininha/core';
import { TasksPage, type TasksNotice } from '@/pages/tasks';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';

export { tasksMetadata as metadata } from '@/pages/tasks';

const NOTICES: readonly TasksNotice[] = [
  'criada',
  'criadas',
  'editada',
  'excluida',
  'escolha',
];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ crianca?: string; aviso?: string }>;
}) {
  const { membership } = await requireGuardian();
  const server = getServer();
  const [children, params] = await Promise.all([
    server.children.list(membership.actor),
    searchParams,
  ]);
  // Criança que não é da Família (ou nenhuma na URL): mostra a primeira, sem dizer nada da outra (CA-002-08).
  const selected =
    children.find((child) => child.id === params.crianca) ??
    children[0] ??
    null;
  const tasks = selected
    ? await server.tasks.list(membership.actor, selected.id)
    : [];
  const notice = NOTICES.find((item) => item === params.aviso) ?? null;
  return (
    <TasksPage
      familyChildren={children}
      selectedChildId={selected?.id ?? null}
      tasks={tasks}
      today={toSaoPauloDate(new Date())}
      notice={notice}
    />
  );
}
