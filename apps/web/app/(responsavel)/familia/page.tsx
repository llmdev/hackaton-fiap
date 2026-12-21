import { FamilyPage } from '@/pages/family';
import { requireGuardian } from '@/server/session';

export { familyMetadata as metadata } from '@/pages/family';

export default async function Page() {
  const { membership } = await requireGuardian();
  return <FamilyPage familyName={membership.family.name} guardians={membership.family.guardians} currentGuardianId={membership.actor.id} />;
}
