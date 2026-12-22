import { DomainError, toSaoPauloDate } from '@rotininha/core';
import { notFound } from 'next/navigation';
import { ChildEditorPage } from '@/pages/child-editor';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';

export { editChildMetadata as metadata } from '@/pages/child-editor';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [{ membership }, { id }] = await Promise.all([requireGuardian(), params]);
  // Criança de outra Família ou que não existe: a mesma página 404, sem dizer qual dos dois (CA-002-08).
  const child = await getServer()
    .children.find(membership.actor, id)
    .catch((error: unknown) => {
      if (error instanceof DomainError) notFound();
      throw error;
    });
  return <ChildEditorPage child={child} currentYear={Number(toSaoPauloDate(new Date()).slice(0, 4))} />;
}
