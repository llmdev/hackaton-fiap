import { toSaoPauloDate } from '@rotininha/core';
import { ChildEditorPage } from '@/pages/child-editor';
import { requireGuardian } from '@/server/session';

export { newChildMetadata as metadata } from '@/pages/child-editor';

export default async function Page() {
  await requireGuardian();
  return <ChildEditorPage currentYear={Number(toSaoPauloDate(new Date()).slice(0, 4))} />;
}
