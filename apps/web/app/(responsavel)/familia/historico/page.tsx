import { FamilyHistoryPage } from '@/pages/family-history';
import { getServer } from '@/server/app-server';
import { requireGuardian } from '@/server/session';

export { familyHistoryMetadata as metadata } from '@/pages/family-history';

export default async function Page() {
  const { membership } = await requireGuardian();
  const entries = await getServer().family.listHistory(membership.actor);
  return <FamilyHistoryPage entries={entries} currentGuardianId={membership.actor.id} />;
}
