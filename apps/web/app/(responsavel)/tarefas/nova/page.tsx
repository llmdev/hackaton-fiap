import { toSaoPauloDate } from '@rotininha/core';
import { TaskEditorPage } from '@/pages/task-editor';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';

export { newTaskMetadata as metadata } from '@/pages/task-editor';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ crianca?: string }>;
}) {
  const { membership } = await requireGuardian();
  const [children, params] = await Promise.all([
    getServer().children.list(membership.actor),
    searchParams,
  ]);
  const defaultChildId =
    children.find((child) => child.id === params.crianca)?.id ?? null;
  return (
    <TaskEditorPage
      familyChildren={children}
      defaultChildId={defaultChildId}
      today={toSaoPauloDate(new Date())}
    />
  );
}
