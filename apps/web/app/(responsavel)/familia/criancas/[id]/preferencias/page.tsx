import { DomainError } from '@rotininha/core';
import { notFound } from 'next/navigation';
import { ChildPreferencesPage } from '@/pages/child-preferences';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';

export { childPreferencesMetadata as metadata } from '@/pages/child-preferences';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const [{ membership }, { id }] = await Promise.all([requireGuardian(), params]);
  const server = getServer();
  // Criança de outra Família ou que não existe: a mesma página 404, sem dizer qual dos dois (CA-002-08).
  const [child, preferences] = await Promise.all([server.children.find(membership.actor, id), server.preferences.get(membership.actor, id)]).catch(
    (error: unknown) => {
      if (error instanceof DomainError) notFound();
      throw error;
    },
  );
  return <ChildPreferencesPage child={child} preferences={preferences} />;
}
