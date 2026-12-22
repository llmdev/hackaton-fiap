import { FamilyEditorPage } from '@/pages/family-editor';
import { requireGuardian } from '@/server/session';

export { familyEditorMetadata as metadata } from '@/pages/family-editor';

export default async function Page() {
  const { membership } = await requireGuardian();
  return <FamilyEditorPage family={membership.family} />;
}
