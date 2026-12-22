import { FamilyPage } from '@/pages/family';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';

export { familyMetadata as metadata } from '@/pages/family';

export default async function Page({ searchParams }: { searchParams: Promise<{ excluida?: string; removido?: string }> }) {
  const { membership } = await requireGuardian();
  const [children, params] = await Promise.all([getServer().children.list(membership.actor), searchParams]);
  return (
    <FamilyPage
      family={membership.family}
      currentGuardianId={membership.actor.id}
      familyChildren={children}
      childDeleted={params.excluida === '1'}
      guardianRemoved={params.removido === '1'}
    />
  );
}
